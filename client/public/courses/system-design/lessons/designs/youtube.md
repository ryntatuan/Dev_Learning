# Design YouTube (Video Streaming)

YouTube combines two radically different engineering workloads: a **CPU-intensive asynchronous media transcoding pipeline** on the upload path and one of the planet's largest **edge-cached bandwidth delivery networks** on the playback path.

![YouTube Video Transcoding & Adaptive CDN Delivery](images/sd-youtube.svg)

## 1. Requirements & Bandwidth Math

### Core Scope
- Creators upload large video files (up to gigabytes) with resumable uploads.
- Viewers stream videos smoothly across flaky mobile networks and 4K smart TVs (**Adaptive Bitrate Streaming**).
- Users search titles, view thumbnails, like/comment, and track view counts.

### Back-of-the-Envelope Scale (1B+ Users, 5B Views/Day)

| Metric | Estimate | Architectural Takeaway |
|---|---|---|
| **Uploads** | ~500 hours of video/minute | Must split and transcode in parallel DAG workers |
| **Playback Read Ratio** | **`~200:1`** views to uploads | CDN offload is mandatory; origin cannot serve viewers directly |
| **Daily Storage Added** | `~250 TB/day` raw → **`~1 PB/day`** across bitrates/codecs | Tiered Object Storage (Hot SSD → Warm → Cold Archive) |
| **Egress Bandwidth** | Tens of **Tbps** globally | Push top 20% hot videos to ISP-embedded CDN PoPs |

## 2. Upload & Parallel DAG Transcoding Pipeline

Uploading a 4 GB raw `.mov` file and transcoding it sequentially on one server would take hours.

1. **Resumable Chunked Upload:** The client splits the raw video into small chunks (`5–10 MB`) and uploads directly to an Upload/Raw Object Store via presigned URLs. If Wi-Fi drops at 74%, only remaining chunks resume.
2. **GOP Splitting (Group of Pictures):** An ingestion worker splits the video along keyframe boundaries (GOPs, e.g., 2–10 second segments) so **hundreds of stateless encoder workers** can transcode the same video in parallel!
3. **DAG Processing Graph:** An orchestrator runs parallel tasks per segment:
   - Video encoding across resolutions (`360p, 480p, 720p, 1080p, 4K`) & codecs (`H.264, VP9, AV1`).
   - Audio extraction & normalization.
   - Thumbnail generation, closed-caption speech-to-text, copyright/safety scanning.
4. **Manifest Assembly:** Workers merge encoded chunks into **HLS (`.m3u8`)** and **MPEG-DASH (`.mpd`)** manifests pointing to short immutable video segments stored in Object Storage.

## 3. Adaptive Bitrate Streaming (ABR) & Edge CDN

- **How ABR Works:** The video player downloads the HLS/DASH manifest and fetches 4-second video segments sequentially. After every segment, it measures real-time throughput and buffer health—seamlessly stepping down from `1080p` to `480p` inside a tunnel and back up to `4K` on Wi-Fi with zero rebuffering!
- **Multi-Tier CDN Caching:**
  - **Tier 1 (ISP Edge PoPs):** Cache the hottest ~5–10% viral videos physically inside ISP networks (`< 10 ms` RTT, zero transit fee).
  - **Tier 2 (Regional CDN Caches):** Serve medium-popularity catalog videos.
  - **Origin Object Store:** Long-tail videos watched twice a year stream on demand from regional object storage.

## 4. Metadata, Deduplication & View Counter Scaling

- **Metadata DB (Sharded MySQL/Vitess):** Stores `video_id`, `channel_id`, `title`, `status`, `manifest_url` with Read Replicas + Redis cache for video watch pages.
- **Perceptual Deduplication:** Compute video fingerprints during ingestion to detect exact duplicates or copyright matches before spending GPU/CPU cycles re-encoding.
- **High-Throughput View Counters:** Never run `UPDATE videos SET views = views + 1` on every play! Buffer view events in **Kafka**, deduplicate bot traffic in stream processors (Flink), and flush aggregated counts to the DB every few seconds.
