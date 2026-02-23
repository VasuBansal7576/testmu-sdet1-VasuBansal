# Test Failure Summary

## Total Failures
3

## Failures By Browser
- chromium: 1
- firefox: 1
- webkit: 1

## Unique Failed Tests
- invalid login should show error message

## Flaky Tests
- invalid login should show error message

## Cross Browser Issues
- None

## Top Error
```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /inventory/
Received string:  "https://www.saucedemo.com/"
Timeout: 5000ms

Call log:
  - Expect "toHaveURL" with timeout 5000ms
    9 × unexpected value "https://www.saucedemo.com/"
```
