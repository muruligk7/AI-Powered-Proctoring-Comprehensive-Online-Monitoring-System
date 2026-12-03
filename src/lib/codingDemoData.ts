/**
 * APPCOM Coding Module — Demo Problems
 * Used in demo mode when no Judge0 key is configured.
 */

import { CodingProblem } from '@/types';

// ─── Starter code templates per language ──────────────────────────────────────
const starterCode = {
  python: {
    twoSum: `def two_sum(nums, target):
    # Write your solution here
    seen = {}
    for i, n in enumerate(nums):
        diff = target - n
        if diff in seen:
            return [seen[diff], i]
        seen[n] = i
    return []

# Read input
line1 = input().split()
nums = list(map(int, line1))
target = int(input())
print(two_sum(nums, target))
`,
    palindrome: `def is_palindrome(s):
    # Write your solution here
    s = ''.join(c.lower() for c in s if c.isalnum())
    return s == s[::-1]

s = input()
print(is_palindrome(s))
`,
    fibonacci: `def fibonacci(n):
    # Write your solution here
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b
    return b

n = int(input())
print(fibonacci(n))
`,
  },
  cpp: {
    twoSum: `#include <bits/stdc++.h>
using namespace std;

vector<int> twoSum(vector<int>& nums, int target) {
    // Write your solution here
    unordered_map<int,int> seen;
    for (int i = 0; i < nums.size(); i++) {
        int diff = target - nums[i];
        if (seen.count(diff)) return {seen[diff], i};
        seen[nums[i]] = i;
    }
    return {};
}

int main() {
    int n; cin >> n;
    vector<int> nums(n);
    for (auto& x : nums) cin >> x;
    int target; cin >> target;
    auto res = twoSum(nums, target);
    cout << "[" << res[0] << ", " << res[1] << "]" << endl;
    return 0;
}
`,
    palindrome: `#include <bits/stdc++.h>
using namespace std;

bool isPalindrome(string s) {
    // Write your solution here
    string filtered;
    for (char c : s) if (isalnum(c)) filtered += tolower(c);
    string rev = filtered;
    reverse(rev.begin(), rev.end());
    return filtered == rev;
}

int main() {
    string s;
    getline(cin, s);
    cout << (isPalindrome(s) ? "true" : "false") << endl;
    return 0;
}
`,
    fibonacci: `#include <bits/stdc++.h>
using namespace std;

long long fibonacci(int n) {
    // Write your solution here
    if (n <= 1) return n;
    long long a = 0, b = 1;
    for (int i = 2; i <= n; i++) {
        long long c = a + b;
        a = b; b = c;
    }
    return b;
}

int main() {
    int n; cin >> n;
    cout << fibonacci(n) << endl;
    return 0;
}
`,
  },
  c: {
    twoSum: `#include <stdio.h>
#include <stdlib.h>

// Write your solution here
void twoSum(int* nums, int numsSize, int target, int* out) {
    for (int i = 0; i < numsSize; i++) {
        for (int j = i+1; j < numsSize; j++) {
            if (nums[i] + nums[j] == target) {
                out[0] = i; out[1] = j; return;
            }
        }
    }
}

int main() {
    int n; scanf("%d", &n);
    int* nums = malloc(n * sizeof(int));
    for (int i = 0; i < n; i++) scanf("%d", &nums[i]);
    int target; scanf("%d", &target);
    int out[2];
    twoSum(nums, n, target, out);
    printf("[%d, %d]\\n", out[0], out[1]);
    free(nums);
    return 0;
}
`,
    palindrome: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int isPalindrome(char* s) {
    // Write your solution here
    int n = strlen(s);
    int l = 0, r = n - 1;
    while (l < r) {
        while (l < r && !isalnum(s[l])) l++;
        while (l < r && !isalnum(s[r])) r--;
        if (tolower(s[l]) != tolower(s[r])) return 0;
        l++; r--;
    }
    return 1;
}

int main() {
    char s[1001];
    fgets(s, sizeof(s), stdin);
    s[strcspn(s, "\\n")] = 0;
    printf("%s\\n", isPalindrome(s) ? "true" : "false");
    return 0;
}
`,
    fibonacci: `#include <stdio.h>

long long fibonacci(int n) {
    // Write your solution here
    if (n <= 1) return n;
    long long a = 0, b = 1, c;
    for (int i = 2; i <= n; i++) {
        c = a + b; a = b; b = c;
    }
    return b;
}

int main() {
    int n; scanf("%d", &n);
    printf("%lld\\n", fibonacci(n));
    return 0;
}
`,
  },
  java: {
    twoSum: `import java.util.*;

public class Main {
    // Write your solution here
    public static int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int diff = target - nums[i];
            if (seen.containsKey(diff)) return new int[]{seen.get(diff), i};
            seen.put(nums[i], i);
        }
        return new int[]{};
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int[] nums = new int[n];
        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();
        int target = sc.nextInt();
        int[] res = twoSum(nums, target);
        System.out.println("[" + res[0] + ", " + res[1] + "]");
    }
}
`,
    palindrome: `import java.util.*;

public class Main {
    public static boolean isPalindrome(String s) {
        // Write your solution here
        StringBuilder sb = new StringBuilder();
        for (char c : s.toCharArray())
            if (Character.isLetterOrDigit(c)) sb.append(Character.toLowerCase(c));
        String filtered = sb.toString();
        return filtered.equals(sb.reverse().toString());
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String s = sc.nextLine();
        System.out.println(isPalindrome(s));
    }
}
`,
    fibonacci: `import java.util.*;

public class Main {
    public static long fibonacci(int n) {
        // Write your solution here
        if (n <= 1) return n;
        long a = 0, b = 1;
        for (int i = 2; i <= n; i++) {
            long c = a + b; a = b; b = c;
        }
        return b;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        System.out.println(fibonacci(n));
    }
}
`,
  },
};

// ─── Demo problems ─────────────────────────────────────────────────────────────
export const DEMO_CODING_PROBLEMS: CodingProblem[] = [
  {
    id: 'prob-001',
    title: 'Two Sum',
    difficulty: 'easy',
    tags: ['Array', 'Hash Table'],
    timeLimit: 2000,
    memoryLimit: 256,
    description: `Given an array of integers \`nums\` and an integer \`target\`, return the **indices** of the two numbers such that they add up to \`target\`.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice.

You can return the answer in any order.`,
    constraints: [
      '2 ≤ nums.length ≤ 10⁴',
      '-10⁹ ≤ nums[i] ≤ 10⁹',
      '-10⁹ ≤ target ≤ 10⁹',
      'Only one valid answer exists.',
    ],
    examples: [
      {
        input: '4\n2 7 11 15\n9',
        output: '[0, 1]',
        explanation: 'nums[0] + nums[1] = 2 + 7 = 9 = target. Return [0, 1].',
      },
      {
        input: '3\n3 2 4\n6',
        output: '[1, 2]',
        explanation: 'nums[1] + nums[2] = 2 + 4 = 6 = target.',
      },
    ],
    testCases: [
      { id: 'tc-1', input: '4\n2 7 11 15\n9', expectedOutput: '[0, 1]', label: 'Example 1', isHidden: false },
      { id: 'tc-2', input: '3\n3 2 4\n6', expectedOutput: '[1, 2]', label: 'Example 2', isHidden: false },
      { id: 'tc-3', input: '2\n3 3\n6', expectedOutput: '[0, 1]', label: 'Edge case', isHidden: true },
      { id: 'tc-4', input: '5\n1 5 3 8 2\n10', expectedOutput: '[1, 3]', label: 'Hidden 1', isHidden: true },
    ],
    starterCode: starterCode.python.twoSum,
    starterCodeByLanguage: {
      python: starterCode.python.twoSum,
      cpp: starterCode.cpp.twoSum,
      c: starterCode.c.twoSum,
      java: starterCode.java.twoSum,
    },
  },
  {
    id: 'prob-002',
    title: 'Valid Palindrome',
    difficulty: 'easy',
    tags: ['String', 'Two Pointers'],
    timeLimit: 1000,
    memoryLimit: 128,
    description: `A phrase is a **palindrome** if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers.

Given a string \`s\`, return \`true\` if it is a palindrome, or \`false\` otherwise.`,
    constraints: [
      '1 ≤ s.length ≤ 2 × 10⁵',
      's consists only of printable ASCII characters.',
    ],
    examples: [
      {
        input: 'A man, a plan, a canal: Panama',
        output: 'true',
        explanation: '"amanaplanacanalpanama" is a palindrome.',
      },
      {
        input: 'race a car',
        output: 'false',
        explanation: '"raceacar" is not a palindrome.',
      },
    ],
    testCases: [
      { id: 'tc-1', input: 'A man, a plan, a canal: Panama', expectedOutput: 'true', label: 'Example 1', isHidden: false },
      { id: 'tc-2', input: 'race a car', expectedOutput: 'false', label: 'Example 2', isHidden: false },
      { id: 'tc-3', input: ' ', expectedOutput: 'true', label: 'Single space', isHidden: true },
      { id: 'tc-4', input: 'Was it a car or a cat I saw?', expectedOutput: 'true', label: 'Hidden 1', isHidden: true },
    ],
    starterCode: starterCode.python.palindrome,
    starterCodeByLanguage: {
      python: starterCode.python.palindrome,
      cpp: starterCode.cpp.palindrome,
      c: starterCode.c.palindrome,
      java: starterCode.java.palindrome,
    },
  },
  {
    id: 'prob-003',
    title: 'Fibonacci Number',
    difficulty: 'medium',
    tags: ['Math', 'Dynamic Programming', 'Recursion'],
    timeLimit: 1000,
    memoryLimit: 128,
    description: `The **Fibonacci numbers**, commonly denoted \`F(n)\`, form a sequence, called the **Fibonacci sequence**, such that each number is the sum of the two preceding ones, starting from 0 and 1. That is:

\`\`\`
F(0) = 0, F(1) = 1
F(n) = F(n - 1) + F(n - 2), for n > 1
\`\`\`

Given \`n\`, calculate \`F(n)\`.`,
    constraints: [
      '0 ≤ n ≤ 30',
    ],
    examples: [
      {
        input: '2',
        output: '1',
        explanation: 'F(2) = F(1) + F(0) = 1 + 0 = 1.',
      },
      {
        input: '10',
        output: '55',
        explanation: 'F(10) = 55.',
      },
    ],
    testCases: [
      { id: 'tc-1', input: '2', expectedOutput: '1', label: 'F(2)', isHidden: false },
      { id: 'tc-2', input: '10', expectedOutput: '55', label: 'F(10)', isHidden: false },
      { id: 'tc-3', input: '0', expectedOutput: '0', label: 'F(0)', isHidden: true },
      { id: 'tc-4', input: '30', expectedOutput: '832040', label: 'F(30)', isHidden: true },
    ],
    starterCode: starterCode.python.fibonacci,
    starterCodeByLanguage: {
      python: starterCode.python.fibonacci,
      cpp: starterCode.cpp.fibonacci,
      c: starterCode.c.fibonacci,
      java: starterCode.java.fibonacci,
    },
  },
];
