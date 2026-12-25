/**
 * Structured data for the CodeArena Phase 1 Landing Page.
 * Includes 3 real interactive JS sandbox problems with runnable assertions,
 * 10 curated preview problems, 4 learning tracks, contest previews,
 * Elo rating tiers, 9-phase roadmap specs, and FAQs.
 */

export const SANDBOX_PROBLEMS = [
  {
    id: 'two-sum',
    code: 'CA-001',
    title: 'Two Sum',
    shortTitle: 'Two Sum',
    difficulty: 'Easy',
    fnName: 'twoSum',
    brief: 'Return indices of the two numbers that add up to target.',
    starterCode: `function twoSum(nums, target) {\n  // Write your solution here\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    solutionCode: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return [seen.get(complement), i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    testCases: [
      { label: 'Case 1', args: [[2, 7, 11, 15], 9], expected: [0, 1], compareMode: 'pair-unordered' },
      { label: 'Case 2', args: [[3, 2, 4], 6], expected: [1, 2], compareMode: 'pair-unordered' },
      { label: 'Case 3', args: [[3, 3], 6], expected: [0, 1], compareMode: 'pair-unordered' },
      { label: 'Case 4', args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4], compareMode: 'pair-unordered' }
    ]
  },
  {
    id: 'valid-parentheses',
    code: 'CA-020',
    title: 'Valid Parentheses',
    shortTitle: 'Parentheses',
    difficulty: 'Easy',
    fnName: 'isValid',
    brief: 'Determine if bracket sequence (), {}, [] is validly nested.',
    starterCode: `function isValid(s) {\n  const stack = [];\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (ch in pairs) {\n      if (stack.pop() !== pairs[ch]) return false;\n    } else {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}`,
    solutionCode: `function isValid(s) {\n  const stack = [];\n  const closeToOpen = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (closeToOpen[ch]) {\n      if (stack.pop() !== closeToOpen[ch]) return false;\n    } else {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}`,
    testCases: [
      { label: 'Case 1', args: ['()[]{}'], expected: true },
      { label: 'Case 2', args: ['(]'], expected: false },
      { label: 'Case 3', args: ['({[]})'], expected: true },
      { label: 'Case 4', args: ['([)]'], expected: false }
    ]
  },
  {
    id: 'max-subarray',
    code: 'CA-053',
    title: 'Maximum Subarray',
    shortTitle: 'Max Subarray',
    difficulty: 'Medium',
    fnName: 'maxSubArray',
    brief: 'Find the contiguous subarray with the largest sum (Kadane).',
    starterCode: `function maxSubArray(nums) {\n  let best = nums[0];\n  let current = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    current = Math.max(nums[i], current + nums[i]);\n    best = Math.max(best, current);\n  }\n  return best;\n}`,
    solutionCode: `function maxSubArray(nums) {\n  let best = nums[0];\n  let curr = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    curr = Math.max(nums[i], curr + nums[i]);\n    best = Math.max(best, curr);\n  }\n  return best;\n}`,
    testCases: [
      { label: 'Case 1', args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { label: 'Case 2', args: [[1]], expected: 1 },
      { label: 'Case 3', args: [[5, 4, -1, 7, 8]], expected: 23 },
      { label: 'Case 4', args: [[-4, -2, -9]], expected: -2 }
    ]
  }
];

export const PREVIEW_PROBLEMS = [
  {
    id: 'CA-001',
    title: 'Two Sum',
    sandboxId: 'two-sum',
    difficulty: 'Easy',
    topics: ['Arrays', 'Hash Map'],
    targetTime: 'O(n)',
    description:
      'Given an array of integers nums and an integer target, return the indices of the two numbers such that they add up to target. Assume each input has exactly one solution and you may not use the same element twice.',
    examples: [
      'Input: nums = [2, 7, 11, 15], target = 9\nOutput: [0, 1]',
      'Input: nums = [3, 2, 4], target = 6\nOutput: [1, 2]'
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i], target <= 10^9', 'Exactly one valid answer exists'],
    hint: 'Store previously seen values and their indices in a hash map so each complement lookup runs in O(1).'
  },
  {
    id: 'CA-020',
    title: 'Valid Parentheses',
    sandboxId: 'valid-parentheses',
    difficulty: 'Easy',
    topics: ['Stack', 'Strings'],
    targetTime: 'O(n)',
    description:
      'Given a string containing only parentheses characters "(", ")", "{", "}", "[" and "]", determine if the input string is valid: every open bracket must be closed by the same type in the correct order.',
    examples: [
      'Input: s = "()[]{}"\nOutput: true',
      'Input: s = "([)]"\nOutput: false'
    ],
    constraints: ['1 <= s.length <= 10^4', 's consists only of brackets ()[]{}'],
    hint: 'Push opening brackets onto a stack. On each closing bracket, verify the top of the stack matches.'
  },
  {
    id: 'CA-053',
    title: 'Maximum Subarray',
    sandboxId: 'max-subarray',
    difficulty: 'Medium',
    topics: ['Arrays', 'DP'],
    targetTime: 'O(n)',
    description:
      'Given an integer array nums, find the contiguous subarray containing at least one number which has the largest sum and return its sum.',
    examples: [
      'Input: nums = [-2,1,-3,4,-1,2,1,-5,4]\nOutput: 6  // [4,-1,2,1]',
      'Input: nums = [5,4,-1,7,8]\nOutput: 23'
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    hint: "At each element decide whether to extend the current subarray or start fresh at nums[i] (Kadane's algorithm)."
  },
  {
    id: 'CA-102',
    title: 'Binary Tree Level Order Traversal',
    difficulty: 'Medium',
    topics: ['Trees', 'BFS'],
    targetTime: 'O(n)',
    description:
      'Given the root of a binary tree, return the level-order traversal of its nodes’ values from left to right, level by level.',
    examples: ['Input: root = [3,9,20,null,null,15,7]\nOutput: [[3],[9,20],[15,7]]'],
    constraints: ['0 <= number of nodes <= 2000', '-1000 <= Node.val <= 1000'],
    hint: 'Use a FIFO queue and snapshot queue.length at the start of each level.'
  },
  {
    id: 'CA-121',
    title: 'Best Time to Buy and Sell Stock',
    difficulty: 'Easy',
    topics: ['Arrays', 'Greedy'],
    targetTime: 'O(n)',
    description:
      'You are given an array prices where prices[i] is the price of a stock on day i. Maximize profit by choosing a single day to buy and a later day to sell.',
    examples: ['Input: prices = [7,1,5,3,6,4]\nOutput: 5  // buy at 1, sell at 6'],
    constraints: ['1 <= prices.length <= 10^5', '0 <= prices[i] <= 10^4'],
    hint: 'Track the lowest price seen so far and update max profit at every subsequent day.'
  },
  {
    id: 'CA-146',
    title: 'LRU Cache',
    difficulty: 'Medium',
    topics: ['Design', 'Hash Map'],
    targetTime: 'O(1)',
    description:
      'Design a data structure following Least Recently Used (LRU) eviction with O(1) average time complexity for both get and put operations.',
    examples: ['put(1,1), put(2,2), get(1) -> 1, put(3,3) evicts 2, get(2) -> -1'],
    constraints: ['1 <= capacity <= 3000', 'At most 2 * 10^5 calls to get and put'],
    hint: 'Combine a hash map with a doubly linked list (or JavaScript Map insertion ordering).'
  },
  {
    id: 'CA-200',
    title: 'Number of Islands',
    difficulty: 'Medium',
    topics: ['Graphs', 'DFS'],
    targetTime: 'O(m·n)',
    description:
      'Given an m x n 2D grid map of "1"s (land) and "0"s (water), count the number of distinct islands connected horizontally or vertically.',
    examples: ['Input: 4x5 grid with three separate clusters\nOutput: 3'],
    constraints: ['1 <= m, n <= 300', 'grid[i][j] is "0" or "1"'],
    hint: 'When encountering unvisited land, increment the island count and flood-fill its neighbors via DFS/BFS.'
  },
  {
    id: 'CA-295',
    title: 'Find Median from Data Stream',
    difficulty: 'Hard',
    topics: ['Heap', 'Design'],
    targetTime: 'O(log n)',
    description:
      'Design a structure supporting addNum(num) from a stream and findMedian() returning the current median in constant time.',
    examples: ['addNum(1), addNum(2), findMedian() -> 1.5, addNum(3), findMedian() -> 2'],
    constraints: ['-10^5 <= num <= 10^5', 'At least one element before findMedian is called'],
    hint: 'Maintain a max-heap for the lower half and a min-heap for the upper half, keeping sizes balanced within 1.'
  },
  {
    id: 'CA-322',
    title: 'Coin Change',
    difficulty: 'Medium',
    topics: ['DP', 'Arrays'],
    targetTime: 'O(a·c)',
    description:
      'Given coin denominations and a total amount, compute the fewest number of coins needed to make up that amount, or return -1 if impossible.',
    examples: ['Input: coins = [1,2,5], amount = 11\nOutput: 3  // 5 + 5 + 1'],
    constraints: ['1 <= coins.length <= 12', '0 <= amount <= 10^4'],
    hint: 'Use bottom-up DP where dp[x] stores the minimum coins needed to form amount x.'
  },
  {
    id: 'CA-042',
    title: 'Trapping Rain Water',
    difficulty: 'Hard',
    topics: ['Two Pointers', 'Stack'],
    targetTime: 'O(n)',
    description:
      'Given n non-negative integers representing an elevation map where each bar has width 1, compute how much water it can trap after raining.',
    examples: ['Input: height = [0,1,0,2,1,0,1,3,2,1,2,1]\nOutput: 6'],
    constraints: ['1 <= height.length <= 2 * 10^4', '0 <= height[i] <= 10^5'],
    hint: 'Use two pointers advancing the side with the smaller max height seen so far.'
  }
];

export const SKILL_TRACKS = [
  {
    id: 'dsa-core',
    level: 'Beginner → Core',
    count: '42 Modules',
    title: 'DSA Foundations',
    description: 'Master arrays, hash maps, sliding windows, stacks, queues, linked lists, and binary search.',
    progress: 72,
    syllabus: [
      'Complexity Analysis (Big-O Time & Space)',
      'Arrays, Prefix Sums & Two Pointers',
      'Hash Maps & Frequency Patterns',
      'Sliding Window Variable & Fixed Frames',
      'Stacks, Monotonic Stacks & Queues',
      'Binary Search on Answer Space'
    ]
  },
  {
    id: 'dp-mastery',
    level: 'Intermediate',
    count: '28 Modules',
    title: 'Dynamic Programming',
    description: 'Turn intimidating recursion problems into clean memoized and tabulated state transitions.',
    progress: 54,
    syllabus: [
      '1D State Recurrences & House Robber Variants',
      'Unbounded & 0/1 Knapsack Families',
      'Grid Paths & Obstacle DP',
      'Longest Increasing Subsequence Patterns',
      'Interval & String Edit Distance DP',
      'State Compression & Space Optimization'
    ]
  },
  {
    id: 'graphs-trees',
    level: 'Intermediate → Adv',
    count: '30 Modules',
    title: 'Graphs & Trees',
    description: 'Build intuition for BFS/DFS, topological sort, shortest paths, Union-Find, and tries.',
    progress: 40,
    syllabus: [
      'Tree Traversals, LCA & Serialization',
      'Connected Components & Flood Fill',
      'Topological Sort & Cycle Detection',
      'Dijkstra, Bellman-Ford & 0-1 BFS',
      'Disjoint Set Union (Union-Find)',
      'Prefix Tries & Segment Trees'
    ]
  },
  {
    id: 'interview-sprint',
    level: 'All Levels',
    count: '75 Challenges',
    title: 'Interview Sprint 75',
    description: 'A high-signal curated set covering the most frequently tested patterns in technical interviews.',
    progress: 64,
    syllabus: [
      'Week 1: Arrays, Strings & Hashing Essentials',
      'Week 2: Linked Lists, Trees & Recursion',
      'Week 3: Graphs, Heaps & Backtracking',
      'Week 4: Dynamic Programming & Intervals',
      'Mock Timed 60-Minute Arena Rounds'
    ]
  }
];

export const UPCOMING_CONTESTS = [
  {
    id: 'weekly-104',
    title: 'Weekly Arena #104',
    schedule: 'Sat · 8:00 PM IST · 90 min · 4 Problems',
    badge: 'Rated'
  },
  {
    id: 'biweekly-42',
    title: 'Biweekly Speedrun #42',
    schedule: 'Next Wed · 7:30 PM IST · 60 min · 3 Problems',
    badge: 'Rated'
  },
  {
    id: 'graph-challenge',
    title: 'Graph Theory Sprint',
    schedule: 'Next Sun · 10:00 AM IST · 120 min · 5 Problems',
    badge: 'Special'
  }
];

export const RATING_TIERS = [
  { code: 'GM', name: 'Grandmaster', note: 'Top tier competitive problem solvers', range: '2400+', cls: 'tier-gm' },
  { code: 'MS', name: 'Master', note: 'Consistent podium & Hard clears', range: '2000–2399', cls: 'tier-master' },
  { code: 'CM', name: 'Candidate', note: 'Fast Medium & solid DP/Graph skills', range: '1700–1999', cls: 'tier-cand' },
  { code: 'SP', name: 'Specialist', note: 'Reliable contest performance', range: '1400–1699', cls: 'tier-spec' },
  { code: 'AP', name: 'Apprentice', note: 'Building core algorithmic fluency', range: '< 1400', cls: 'tier-app' }
];

export const ROADMAP_PHASES = [
  {
    num: 1,
    title: 'Landing Page',
    status: 'live',
    statusLabel: 'Live Now',
    summary: 'Flagship obsidian & violet landing experience with modular HTML/CSS/JS architecture and a real in-browser JavaScript sandbox.',
    deliverables: [
      'Scalable CSS token & component system',
      'Fully responsive desktop, tablet & mobile layouts',
      'Working JS coding sandbox with real test assertions',
      'Filterable problem preview, tracks, contests & FAQ'
    ]
  },
  {
    num: 2,
    title: 'Student Dashboard',
    status: 'next',
    statusLabel: 'Next Up',
    summary: 'Personalized learner workspace displaying progress rings, submission heatmaps, streaks, and recommended daily problems.',
    deliverables: [
      'Difficulty breakdown & topic mastery charts',
      'Activity streak calendar heatmap',
      'Recent submissions feed & quick resume'
    ]
  },
  {
    num: 3,
    title: 'Coding Problems',
    status: 'planned',
    statusLabel: 'Planned',
    summary: 'Dedicated problems index and rich problem-details page with multi-tag filters, pagination, bookmarks, and editorial tabs.',
    deliverables: [
      'Full searchable problem catalog',
      'Rich problem detail view with constraints & hints',
      'Bookmark lists & completion state badges'
    ]
  },
  {
    num: 4,
    title: 'Online Code Editor',
    status: 'planned',
    statusLabel: 'Planned',
    summary: 'Resizable split-pane IDE built on Monaco Editor with multi-language templates, themes, custom test inputs, and keyboard shortcuts.',
    deliverables: [
      'Monaco Editor integration with IntelliSense',
      'Split-pane resizable workspace',
      'Custom test case runner UI'
    ]
  },
  {
    num: 5,
    title: 'Authentication',
    status: 'planned',
    statusLabel: 'Planned',
    summary: 'Clean Sign Up, Sign In, password validation, session handling, and protected user routes with profile management.',
    deliverables: [
      'Sign In / Register / Forgot Password flows',
      'Form validation & accessible error states',
      'Protected Dashboard & Profile pages'
    ]
  },
  {
    num: 6,
    title: 'Node.js & MongoDB',
    status: 'planned',
    statusLabel: 'Planned',
    summary: 'Production REST API powered by Express and MongoDB schemas for users, problems, submissions, contests, and admin controls.',
    deliverables: [
      'Express API with JWT auth & rate limiting',
      'MongoDB schemas & indexed queries',
      'Admin CRUD endpoints for problem authoring'
    ]
  },
  {
    num: 7,
    title: 'Judge0 Execution',
    status: 'planned',
    statusLabel: 'Planned',
    summary: 'Secure sandboxed remote execution via Judge0 supporting JavaScript, Python, C++, and Java with strict memory and CPU limits.',
    deliverables: [
      'Async Judge0 submission queue & polling',
      'Hidden test-case grading & verdict badges',
      'TLE, MLE, WA & Compile Error diagnostics'
    ]
  },
  {
    num: 8,
    title: 'Contests & Leaderboard',
    status: 'planned',
    statusLabel: 'Planned',
    summary: 'Live rated contests with penalty scoring, real-time ranking tables, Elo recalculation, and public user profiles.',
    deliverables: [
      'Timed contest lobby & problem locking',
      'Global & friends leaderboard with Elo tiers',
      'Shareable developer profile cards'
    ]
  },
  {
    num: 9,
    title: 'Test & Deploy',
    status: 'planned',
    statusLabel: 'Planned',
    summary: 'Comprehensive automated testing, security hardening, performance audits, CI/CD, and cloud deployment.',
    deliverables: [
      'Unit, API & end-to-end verification',
      'Lighthouse performance & accessibility audit',
      'Production environment & monitoring setup'
    ]
  }
];

export const FAQ_ITEMS = [
  {
    q: 'What actually works right now in Phase 1?',
    a: 'Every section on this landing page is live and functional: the hero JavaScript sandbox executes real user-edited code and verifies test cases inside your browser, the problem table supports live search and difficulty filtering, problem Quick View loads real specs and transfers starter code to the sandbox, contest reminders save to localStorage, and the 9-phase roadmap and FAQ are fully interactive.'
  },
  {
    q: 'Are sign-in and multi-language code execution active yet?',
    a: 'No — by design, we avoid fake authentication or simulated server verdicts. Real authentication arrives in Phase 5, the Node.js/MongoDB backend in Phase 6, and sandboxed Python/C++/Java execution via Judge0 in Phase 7.'
  },
  {
    q: 'Why build CodeArena with modular Vanilla HTML, CSS, and JS first?',
    a: 'Keeping the frontend framework-free with clean ES modules, CSS design tokens, and zero build overhead guarantees fast load times, crystal-clear maintainability, and seamless integration with Monaco Editor and our Express API in upcoming phases.'
  },
  {
    q: 'How will CodeArena execute untrusted user code safely?',
    a: 'In Phase 7, submissions will be dispatched through our Node.js backend to an isolated Judge0 execution sandbox enforcing strict CPU timeouts, memory limits, and network isolation — never executed directly on our API server.'
  },
  {
    q: 'Will CodeArena support desktop, tablet, and mobile screens?',
    a: 'Yes. Every layout uses fluid CSS Grid, Flexbox, responsive clamp typography, and dedicated tablet/mobile breakpoints alongside a touch-friendly slide-over navigation drawer.'
  }
];

export const PHASE_MODAL_CONTENT = {
  auth: {
    badge: 'Phase 5 · Authentication',
    title: 'Account Sign In & Release Updates',
    summary:
      'User accounts, JWT sessions, password hashing, and protected routes are scheduled for Phase 5–6. We do not ship fake login forms pretending to authenticate against a server.',
    tiles: [
      { label: 'Security', value: 'bcrypt + JWT sessions' },
      { label: 'Profiles', value: 'Public handle & stats' },
      { label: 'Progress', value: 'Synced across devices' },
      { label: 'Status', value: 'Planned for Phase 5' }
    ],
    showEmailForm: true
  },
  dashboard: {
    badge: 'Phase 2 · Student Dashboard',
    title: 'Student Dashboard (Up Next)',
    summary:
      'Your command center for tracking daily streaks, Easy/Medium/Hard progress rings, submission heatmaps, and recommended problems.',
    tiles: [
      { label: 'Streaks', value: 'Activity heatmap calendar' },
      { label: 'Mastery', value: 'Per-topic accuracy breakdown' },
      { label: 'Resume', value: 'Continue last solved problem' },
      { label: 'Status', value: 'Next build phase' }
    ]
  },
  problems: {
    badge: 'Phase 3 · Coding Problems',
    title: 'Full Problem Library & Details',
    summary:
      'Expands the 10 preview challenges on this page into a dedicated catalog with multi-tag filtering, bookmarked lists, full editorial tabs, and deep links to the Monaco editor.',
    tiles: [
      { label: 'Catalog', value: 'Multi-tag & status filters' },
      { label: 'Details', value: 'Examples, constraints & hints' },
      { label: 'Lists', value: 'Bookmark & custom study sets' },
      { label: 'Status', value: 'Planned for Phase 3' }
    ]
  },
  editor: {
    badge: 'Phase 4 · Online Code Editor',
    title: 'Monaco Editor Workspace',
    summary:
      'Replaces the lightweight Phase 1 JS preview sandbox with the full Monaco Editor (the engine behind VS Code) featuring resizable panes, themes, and custom test cases.',
    tiles: [
      { label: 'Engine', value: 'Monaco Editor (VS Code core)' },
      { label: 'Shortcuts', value: 'Vim/Emacs optional bindings' },
      { label: 'Layout', value: 'Split-pane resizable UI' },
      { label: 'Status', value: 'Planned for Phase 4' }
    ]
  },
  contests: {
    badge: 'Phase 8 · Contests & Ratings',
    title: 'Rated Contests & Leaderboard Spec',
    summary:
      'Timed competitive rounds with automated Judge0 grading, submission penalty tie-breakers, and transparent Elo tier updates across all participants.',
    tiles: [
      { label: 'Scoring', value: 'Points + time penalty tie-break' },
      { label: 'Ratings', value: 'Dynamic Elo tier system' },
      { label: 'Rounds', value: 'Weekly & Biweekly schedules' },
      { label: 'Status', value: 'Planned for Phase 8' }
    ]
  },
  backend: {
    badge: 'Phase 6 & 7 · Infrastructure',
    title: 'Node.js, MongoDB & Judge0 Architecture',
    summary:
      'A clean REST backend built with Node.js, Express, and MongoDB pairs with Judge0 for isolated multi-language compilation and execution.',
    tiles: [
      { label: 'API Layer', value: 'Node.js + Express REST' },
      { label: 'Database', value: 'MongoDB indexed collections' },
      { label: 'Sandbox', value: 'Judge0 container isolation' },
      { label: 'Admin', value: 'Problem & test suite console' }
    ]
  }
};
