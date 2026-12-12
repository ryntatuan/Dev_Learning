# Design YouTube (Video Streaming)

## System Architecture Overview

![Design YouTube (Video Streaming) diagram 1](images/youtube-overview.png)
![Design YouTube (Video Streaming) diagram 2](images/youtube-detail.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Upload videos, transcode into adaptive bitrate formats (360p/720p/1080p/4K), and stream smoothly.
- Search videos, record view counts, likes, and comments.

### Non-Functional Requirements
- Smooth playback with minimal buffering regardless of client network speed.
- Support massive read:write ratio (~200:1) via global edge caching.

## Back-of-the-Envelope Estimation

5M daily active uploads (~500 hours of video uploaded every minute) and billions of daily views requiring multi-Tbps CDN egress.

## Core API & Data Model

`uploadVideo(user_id, metadata, stream)`, `streamManifest(video_id, quality)`, `searchVideos(query, page_token)`.

## High-Level Design & Scaling Bottlenecks

Uploads hit an **Encoder Queue** where distributed **DAG Processing Workers** split video into GOP segments, transcode parallel resolutions/codecs (HLS/DASH), generate thumbnails, and replicate hot videos to regional **CDNs** while long-tail cold videos live in Bigtable/Colossus object clusters.
