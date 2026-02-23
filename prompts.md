## Generating Login, Dashboard, and API Module Test Cases

```text
Generate test cases using LLM for the following modules.

MODULE 1: Login
Cover:
- Valid login
- Invalid credentials
- Forgot password
- Session expiry
- Brute-force lockout

Return in Gherkin format.
Return structured, clean, production-style cases.

MODULE 2: Dashboard
Cover:
- Widget loading
- Data accuracy
- Filter/sort behavior
- Responsive layout
- Permission-based visibility

Return in Gherkin format.

MODULE 3: REST API
Cover:
- Auth token validation
- CRUD operations
- 4xx and 5xx error handling
- Rate limiting
- Schema validation

Return in Gherkin format.
No explanation.
Only test cases.
```

## AI Root Cause Analysis Call (GLM Integration)

```text
Analyze this Playwright failure and provide likely root cause, confidence, and next debugging steps.
Test: ${firstTest}
Error: ${firstError}

Respond as JSON:
{
  "rootCause": "string",
  "suggestion": "string"
}
```

# Prompt Refinement Notes

Initial attempt produced structured scenarios but lacked explicit performance validation in some cases.

Refinement:
Added instruction to enforce strict Given/When/Then formatting and ensure negative edge cases are included.

Outcome:
Improved clarity, structural consistency, and production alignment.
