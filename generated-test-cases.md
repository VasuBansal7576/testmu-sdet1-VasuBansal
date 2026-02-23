```gherkin
Feature: Login Module

  Background:
    Given the user is on the login page

  Scenario: Valid login with registered user credentials
    Given a registered user exists with username "standard_user" and password "correct_password"
    When the user enters username "standard_user"
    And the user enters password "correct_password"
    And the user clicks the login button
    Then the user should be redirected to the dashboard
    And a valid authenticated session should be created

  Scenario: Invalid login with incorrect password
    Given a registered user exists with username "standard_user" and password "correct_password"
    When the user enters username "standard_user"
    And the user enters password "wrong_password"
    And the user clicks the login button
    Then an authentication error message should be displayed
    And the user should remain on the login page
    And no authenticated session should be created

  Scenario: Forgot password flow sends reset link
    Given a registered user exists with email "user@example.com"
    When the user clicks "Forgot Password"
    And the user submits email "user@example.com"
    Then a password reset confirmation message should be displayed
    And a password reset link should be generated for "user@example.com"

  Scenario: Session expiry forces re-authentication
    Given the user is logged in
    And the session timeout is reached
    When the user navigates to a protected page
    Then the user should be redirected to the login page
    And a "Session expired" message should be displayed

  Scenario: Brute-force lockout after repeated failed attempts
    Given a registered user exists with username "standard_user"
    When the user submits invalid credentials 5 times within 10 minutes
    Then the account should be temporarily locked
    And further login attempts should be blocked
    And a lockout notification should be displayed
```

```gherkin
Feature: Dashboard Module

  Background:
    Given the user is authenticated
    And the user is on the dashboard page

  Scenario: Dashboard widgets load successfully
    When the dashboard is opened
    Then all configured widgets should render within the expected time threshold
    And no widget should display a loading error state

  Scenario: Dashboard data matches backend source
    Given backend metrics are available for the current user
    When the dashboard data is loaded
    Then each widget value should match the corresponding backend API response
    And timestamps should reflect the latest available data snapshot

  Scenario: Filter and sort behavior updates results correctly
    Given a widget supports filtering and sorting
    When the user applies filter "Status: Active"
    And the user sorts by "Created Date" descending
    Then only records with status "Active" should be displayed
    And records should be ordered by "Created Date" descending

  Scenario: Responsive layout adapts across viewport sizes
    Given viewport width is set to 1440
    When the dashboard is displayed
    Then widgets should be arranged in desktop grid layout
    When viewport width is changed to 768
    Then widgets should reflow to tablet layout without overlap
    When viewport width is changed to 375
    Then widgets should reflow to mobile layout with usable spacing

  Scenario: Permission-based visibility enforces access control
    Given user role "Viewer" is logged in
    When the dashboard is loaded
    Then admin-only widgets should not be visible
    And viewer-allowed widgets should be visible
    When user role "Admin" is logged in
    Then admin-only widgets should be visible
```

```gherkin
Feature: REST API Module

  Background:
    Given the API base URL is available

  Scenario: Auth token validation for protected endpoint
    Given a protected endpoint "/v1/resources" exists
    When a request is sent with a valid bearer token
    Then the response status should be 200
    And the response should contain authorized data
    When a request is sent with an invalid bearer token
    Then the response status should be 401
    And the response should contain an authentication error code

  Scenario: CRUD operations lifecycle
    Given endpoint "/v1/items" supports CRUD
    When a POST request is sent with a valid payload
    Then the response status should be 201
    And the response body should include a generated item id
    When a GET request is sent for the created item id
    Then the response status should be 200
    And the response body should match created values
    When a PUT request updates the item
    Then the response status should be 200
    And the response body should reflect updated values
    When a DELETE request removes the item
    Then the response status should be 204
    And a subsequent GET request should return 404

  Scenario: 4xx and 5xx error handling
    When a request is sent with malformed payload to "/v1/items"
    Then the response status should be 400
    And the response should include validation error details
    When a request is sent to unknown endpoint "/v1/unknown"
    Then the response status should be 404
    And the response should include a not-found error code
    When the server encounters an internal failure
    Then the response status should be 500
    And the response should include a generic server error message

  Scenario: Rate limiting enforcement
    Given rate limit policy is 100 requests per minute per client
    When the client sends 101 requests within one minute
    Then the 101st response status should be 429
    And the response should include retry-after metadata

  Scenario: Response and request schema validation
    Given JSON schema is defined for endpoint "/v1/items"
    When a POST request is sent with missing required field "name"
    Then the response status should be 400
    And schema validation errors should be returned
    When a valid request is sent
    Then the response status should be 201
    And the response body should conform to the published response schema
```
