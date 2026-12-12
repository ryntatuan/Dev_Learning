export const REWARD_SCHEDULE = {
  step_read: { xp: 5, credits: 1, label: 'Read 1 theory step', labelVi: 'Đọc xong 1 bước' },
  lesson_complete: { xp: 25, credits: 5, label: 'Complete a lesson', labelVi: 'Hoàn thành bài học' },
  challenge_pass: { xp: 40, credits: 10, label: 'Pass a coding challenge', labelVi: 'Vượt qua thử thách code' },
  quiz_pass: { xp: 30, credits: 8, label: 'Score >= 80% on Quick Quiz', labelVi: 'Đạt >= 80% Quick Quiz' },
  mistake_review: { xp: 15, credits: 3, label: 'Review a mistake card', labelVi: 'Ôn tập lỗi sai' },
  daily_chest: { xp: 60, credits: 25, label: 'Claim Daily Chest', labelVi: 'Mở rương thưởng ngày' },
};

export function computeLevelFromXp(xp = 0) {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
}

export function xpForLevel(level = 1) {
  return 100 * Math.pow(Math.max(1, level) - 1, 2);
}

export function getTitleDisplayName(codeOrName) {
  if (!codeOrName || codeOrName === 'apprentice' || codeOrName === 'Apprentice') {
    return 'Apprentice';
  }
  const found = SHOP_ITEMS.find((i) => i.code === codeOrName || i.name === codeOrName);
  return found ? found.name : codeOrName;
}

export const LEAGUE_TIERS = [
  { id: 'bronze', name: 'Bronze', emoji: '🥉', color: '#cd7f32' },
  { id: 'silver', name: 'Silver', emoji: '🥈', color: '#94a3b8' },
  { id: 'gold', name: 'Gold', emoji: '🥇', color: '#eab308' },
  { id: 'diamond', name: 'Diamond', emoji: '💎', color: '#38bdf8' },
  { id: 'master', name: 'Master', emoji: '👑', color: '#a855f7' },
];

export const SHOP_ITEMS = [
  {
    code: 'streak_freeze',
    kind: 'consumable',
    name: 'Streak Freeze',
    price: 40,
    description: 'Automatically protects your study streak if you miss 1 day (hold up to 2).',
    descriptionVi: 'Bảo vệ chuỗi ngày học tự động khi bạn nghỉ 1 ngày (tối đa giữ 2 cái).',
  },
  {
    code: 'title_js_ninja',
    kind: 'title',
    name: 'JS Ninja',
    price: 100,
    description: 'Profile title displayed next to your name on the Weekly Leaderboard.',
    descriptionVi: 'Danh hiệu hiển thị cạnh tên trên Bảng xếp hạng tuần.',
  },
  {
    code: 'title_ba_architect',
    kind: 'title',
    name: 'BA Strategist',
    price: 100,
    description: 'Signature title for Business Analysis & Product specialists.',
    descriptionVi: 'Danh hiệu dành cho chuyên viên phân tích nghiệp vụ & sản phẩm.',
  },
  {
    code: 'title_bug_hunter',
    kind: 'title',
    name: 'Bug Hunter',
    price: 120,
    description: 'Earned by problem solvers conquering Auto-Graded coding challenges.',
    descriptionVi: 'Danh hiệu dành cho người chinh phục chuỗi thử thách Auto-Grader.',
  },
  {
    code: 'title_polyglot',
    kind: 'title',
    name: 'Polyglot Explorer',
    price: 150,
    description: 'Awarded to multi-language & cross-domain learners.',
    descriptionVi: 'Danh hiệu cho học viên đa ngôn ngữ & đa lĩnh vực.',
  },
  {
    code: 'title_system_thinker',
    kind: 'title',
    name: 'System Thinker',
    price: 200,
    description: 'Prestigious title representing holistic engineering & system mastery.',
    descriptionVi: 'Danh hiệu cao cấp cho tư duy hệ thống toàn diện.',
  },
];

export const BADGE_CATALOG = {
  streak_7: {
    name: '7-Day Streak',
    description: 'Maintain an unbroken 7-day study streak.',
    descriptionVi: 'Duy trì học tập liên tục 7 ngày.',
  },
  first_lesson: {
    name: 'First Commit',
    description: 'Complete your very first lesson.',
    descriptionVi: 'Hoàn thành bài học đầu tiên.',
  },
  polyglot_2: {
    name: 'Polyglot',
    description: 'Study across at least 2 different courses.',
    descriptionVi: 'Học ít nhất 2 khóa học khác nhau.',
  },
};

export const CAPSTONE_STAGES = [
  {
    id: 'stage-1',
    title: 'Stage 1: Data Foundations & Country Utilities',
    days: 'Days 01–08',
    jumpLessonId: 'day-05',
    summary: 'Write pure JS helpers for countries_data.js: total population, currency filtering, number formatting, and search.',
    summaryVi: 'Viết hàm JS thuần xử lý countries_data.js: tổng dân số, lọc tiền tệ, format số và tìm theo tên.',
    tasks: [
      { id: 'cap-1-1', label: 'Implement totalWorldPopulation(countries) using loops', labelVi: 'Viết totalWorldPopulation(countries) bằng vòng lặp' },
      { id: 'cap-1-2', label: 'Filter countries using Euro or any target currency', labelVi: 'Lọc các quốc gia sử dụng đồng Euro hoặc tiền tệ bất kỳ' },
      { id: 'cap-1-3', label: 'Format population numbers with comma separators (e.g. 1,377,422,166)', labelVi: 'Format dân số chuẩn dấu phẩy (vd: 1,377,422,166)' },
    ],
  },
  {
    id: 'stage-2',
    title: 'Stage 2: Analytics with HOF, Set, Map & RegEx',
    days: 'Days 09–14',
    jumpLessonId: 'day-09',
    summary: 'Upgrade with map/filter/reduce, count Top 10 languages with Map, RegEx search, and safe try/catch wrappers.',
    summaryVi: 'Nâng cấp bằng map/filter/reduce, đếm Top 10 ngôn ngữ bằng Map, tìm kiếm RegEx và bọc try/catch.',
    tasks: [
      { id: 'cap-2-1', label: 'Compute Top 10 most populated countries with sort + slice', labelVi: 'Tính Top 10 quốc gia đông dân nhất bằng sort + slice' },
      { id: 'cap-2-2', label: 'Aggregate Top 10 most spoken languages using Map/Set', labelVi: 'Thống kê Top 10 ngôn ngữ phổ biến bằng Map/Set' },
      { id: 'cap-2-3', label: 'Case-insensitive RegEx search (startsWith vs includes)', labelVi: 'Tìm kiếm RegEx (startsWith vs includes, không phân biệt hoa thường)' },
    ],
  },
  {
    id: 'stage-3',
    title: 'Stage 3: OOP Models, Storage & Async API',
    days: 'Days 15–20',
    jumpLessonId: 'day-18',
    summary: 'Design CountryManager & QuizEngine classes, persist Favorites in localStorage, and add async fetch with fallback + debounce.',
    summaryVi: 'Tạo class CountryManager & QuizEngine, lưu Favorites vào localStorage, gọi API kèm fallback và debounce.',
    tasks: [
      { id: 'cap-3-1', label: 'Design CountryManager & QuizEngine classes', labelVi: 'Thiết kế class CountryManager & QuizEngine' },
      { id: 'cap-3-2', label: 'Persist favorites & personal notes in localStorage', labelVi: 'Lưu danh sách yêu thích & ghi chú vào localStorage' },
      { id: 'cap-3-3', label: 'Integrate async fetch with fallback + closure debounce(fn, 300)', labelVi: 'Tích hợp async fetch có fallback + closure debounce(fn, 300)' },
    ],
  },
  {
    id: 'stage-4',
    title: 'Stage 4: Explorer UI & Interactive Bar Charts',
    days: 'Days 21–26',
    jumpLessonId: 'day-25',
    summary: 'Render country cards with Event Delegation, live search filtering, and Top 10 Population / Language bar charts.',
    summaryVi: 'Render thẻ quốc gia bằng Event Delegation, tìm kiếm trực tiếp và biểu đồ cột Top 10 Dân số / Ngôn ngữ.',
    tasks: [
      { id: 'cap-4-1', label: 'Render country card grid using Event Delegation', labelVi: 'Render lưới thẻ quốc gia dùng Event Delegation' },
      { id: 'cap-4-2', label: 'Toggle bar charts between Population and Languages', labelVi: 'Chuyển đổi biểu đồ cột Dân số ↔ Ngôn ngữ' },
      { id: 'cap-4-3', label: 'Open country detail modal with personal notes', labelVi: 'Mở Modal chi tiết quốc gia kèm ghi chú cá nhân' },
    ],
  },
  {
    id: 'stage-5',
    title: 'Stage 5: Geography Quiz & Leaderboard',
    days: 'Days 27–29',
    jumpLessonId: 'day-28',
    summary: 'Build a timed 4-option Capital Quiz mini-game with a persistent high-score Leaderboard.',
    summaryVi: 'Mini-game trắc nghiệm Thủ đô có đếm ngược thời gian và bảng xếp hạng lưu điểm.',
    tasks: [
      { id: 'cap-5-1', label: '4-choice quiz with countdown timer (safe clearInterval)', labelVi: 'Quiz 4 đáp án có bộ đếm giờ (clearInterval an toàn)' },
      { id: 'cap-5-2', label: 'Save & sort player scores on the Leaderboard', labelVi: 'Lưu & sắp xếp điểm người chơi vào Leaderboard' },
    ],
  },
  {
    id: 'stage-6',
    title: 'Stage 6: Form Validation & Clean Code Polish',
    days: 'Day 30',
    jumpLessonId: 'day-30',
    summary: 'Add real-time RegEx validation to the country submission form and polish Clean Code.',
    summaryVi: 'Form đóng góp quốc gia có validate thời gian thực bằng RegEx và rà soát Clean Code.',
    tasks: [
      { id: 'cap-6-1', label: 'Validate name, email, population > 0, and image URL via RegEx', labelVi: 'Validate tên, email, dân số > 0 và URL ảnh bằng RegEx' },
      { id: 'cap-6-2', label: 'Refactor duplicated helpers and remove console warnings', labelVi: 'Refactor hàm trùng lặp và dọn sạch console warning' },
    ],
  },
];
