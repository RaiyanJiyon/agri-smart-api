# 04-API-Specification.md

# 1. Purpose

This document defines the public REST API contract for the AgriSmart backend.

It specifies how client applications communicate with the system by describing endpoint behavior, request and response structures, authentication requirements, error handling conventions, and versioning strategy.

The objective is to provide a stable, consistent, and implementation-independent API contract for frontend applications and future integrations.

# 2. API Design Principles

The AgriSmart API follows these principles:

## AP-001 Resource-Oriented Design

Endpoints shall represent business resources rather than implementation details.

---

## AP-002 Consistency

Similar operations shall follow consistent naming, request formats, and response structures.

---

## AP-003 Statelessness

Each request shall contain all information required for processing.

---

## AP-004 Security

Protected resources shall require authentication before access.

---

## AP-005 Predictability

Successful and failed operations shall follow standardized response formats.

---

## AP-006 Backward Compatibility

Breaking API changes shall be introduced through versioning rather than modifying existing contracts.

---

## AP-007 Clear Responsibilities

Controllers expose the API contract, while business logic remains inside the service layer.

# 3. General Conventions

## 3.1 Base URL

All API endpoints are exposed under a versioned base path.

Example:

```text
/api/v1
```

### 3.1.1 Interactive OpenAPI Specification & Swagger UI

The platform provides a live interactive OpenAPI 3.0.3 specification mounted at:

```text
/api/v1/docs
```

Developer teams and API consumers can inspect schemas, parameters, and execute live API requests directly from this endpoint.

### 3.1.2 Browser Origins and Cookies

Browser clients must call the API using the versioned base URL and send credentials so the browser includes the HttpOnly refresh-token cookie. The API allows credentialed CORS requests only from the origins listed in `CLIENT_URL` (comma-separated). Local UI development uses `http://localhost:3000`; deployments must set `CLIENT_URL` to the exact deployed UI origin, including scheme and port where applicable. `CLIENT_URL` is required by API environment validation; the fallback in the Express CORS middleware does not replace that requirement.

## 3.2 Content Type

Request and response bodies shall use JSON unless otherwise specified.

File upload endpoints may use multipart form data.

## 3.3 Time Format

All timestamps shall use the ISO 8601 standard in UTC unless otherwise documented.

## 3.4 Naming Conventions

The API uses lowercase, hyphenated paths and resource-oriented names where practical. The implemented paths include:

- `/farms`
- `/crop-recommendations`
- `/disease-detection`
- `/ai-assistant`
- `/notification`

## 3.5 Pagination

Pagination is currently implemented on the notification list, admin user list, and admin activity list. These endpoints accept `page` (one-based, minimum 1) and `limit` (1–100).

Pagination is returned inside the endpoint-specific `data` object for the currently implemented paginated routes; see Section 5.5.

## 3.6 Filtering

The admin user list supports `search`, `role`, and `status` filters. The admin activity list supports `adminId`, `targetUserId`, and `action` filters. Other collection endpoints do not currently define filtering parameters.

## 3.7 Sorting

Sorting parameters are not currently exposed by the implemented collection endpoints.

# 4. Authentication

## 4.1 Purpose

This section defines how clients authenticate with the AgriSmart API and how protected resources are accessed.

The authentication mechanism provides a consistent security model while remaining independent of implementation technology.

## 4.2 Authentication Principles

The API follows these authentication principles:

- Public endpoints shall be accessible without authentication.
- Protected endpoints shall require successful authentication.
- Authentication shall be verified before authorization.
- Authentication failures shall return standardized error responses.
- Authentication credentials shall be transmitted securely.

## 4.3 Public Endpoints

The following endpoints do not require a bearer access token:

- `GET /health`
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/verify-email`
- `POST /auth/resend-verification-email`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

## 4.4 Protected Endpoints

Protected business endpoints require a bearer access token. Refresh-token session endpoints use the refresh cookie as noted below.

- Profile, farms, dashboard, crop recommendations, disease detection, AI assistant, and notifications
- `POST /auth/logout-all` and `POST /auth/change-password`
- All admin endpoints (administrator role required)

## 4.5 Authentication Flow

```mermaid
flowchart TD
    A[Client] --> B[Authenticate]
    B --> C[Receive Authentication Credentials]
    C --> D[Access Protected APIs]
    D --> E[Server Verifies Authentication]
    E --> F[Request Processed]
```

## 4.6 Authorization

Authorization determines whether an authenticated user has permission to perform a requested operation.

The API shall enforce authorization according to user roles and business rules.

Administrative endpoints shall require elevated permissions.

## 4.7 Authentication Header

Protected requests shall include the access token returned by login or refresh in the HTTP Authorization header.

Example:

```http
Authorization: Bearer <accessToken>
```

Login and refresh also set an HttpOnly `refreshToken` cookie. Browser clients calling login, refresh, or logout must send credentials. The cookie uses `SameSite=Lax` in development and `SameSite=None; Secure` in production.

## 4.8 Authentication Errors

Authentication-related failures shall return standardized error responses.

Examples include:

- Missing authentication credentials
- Invalid authentication credentials
- Expired authentication credentials
- Insufficient permissions

## 4.9 Session Management

The access token is returned in the JSON response; the refresh token is not returned in JSON. It is stored in the `refreshToken` HttpOnly cookie. `POST /auth/refresh-token` reads and rotates this cookie, returns a new access token, and sets the replacement cookie.

`POST /auth/logout` clears the current refresh cookie. `POST /auth/logout-all` revokes all sessions and requires a bearer access token.

## 4.10 Future Authentication Enhancements

Potential future enhancements include:

- Multi-factor authentication
- Social authentication providers
- Device management
- Single Sign-On (SSO)
- Biometric authentication
- Fine-grained permission management

## 4.11 Endpoint Authentication Matrix

| Module              | Authentication Required                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication      | No for registration, login, verification, and password recovery; refresh/logout use the refresh cookie; logout-all and change-password require a bearer token |
| User Profile        | Yes                                                                                                                                                           |
| Farms               | Yes                                                                                                                                                           |
| Dashboard           | Yes                                                                                                                                                           |
| Crop Recommendation | Yes                                                                                                                                                           |
| Disease Detection   | Yes                                                                                                                                                           |
| AI Assistant        | Yes                                                                                                                                                           |
| Notifications       | Yes                                                                                                                                                           |
| Admin               | Yes (Administrator only)                                                                                                                                      |

# 5. Standard Request & Response Format

## 5.1 Purpose

This section defines the standard structure for API requests and responses.

A consistent contract simplifies client integration, improves maintainability, and provides predictable behavior across all API endpoints.

## 5.2 Request Principles

API requests shall follow these principles:

- Request bodies shall contain only data required by the operation.
- Resource identifiers shall be supplied through path parameters where appropriate.
- Implemented filtering and pagination use query parameters.
- Authentication credentials shall be supplied through request headers.
- File uploads shall use multipart form data when required.
- The health endpoint returns its own health-status payload rather than the standard success envelope.

## 5.3 Standard Success Response

Successful API operations return the following structure:

| Field      | Purpose                                                                 |
| ---------- | ----------------------------------------------------------------------- |
| statusCode | HTTP status code                                                        |
| success    | Always `true`                                                           |
| message    | Human-readable summary of the operation                                 |
| data       | Business data returned by the operation; may be `null`                  |
| meta       | Optional envelope-level metadata; no current route populates this field |

## 5.4 Standard Error Response

Failed API operations return the following structure:

| Field        | Purpose                                                                |
| ------------ | ---------------------------------------------------------------------- |
| success      | Always `false`                                                         |
| status       | HTTP status code                                                       |
| message      | Human-readable error summary                                           |
| errorSources | Optional array of `{ path, message }` validation or rate-limit details |
| retryAfter   | Optional retry delay in seconds                                        |
| stack        | Included only in development                                           |

## 5.5 Pagination Response

The current paginated endpoints are `GET /notification`, `GET /admin/users`, and `GET /admin/activity`. Their pagination is nested inside `data.pagination` with `{ page, limit, total, totalPages }`. Notification list data also includes `notifications` and `unreadCount`; admin user list data includes `users`; admin activity data includes `activities`. These routes do not currently populate the envelope-level `meta` field.

## 5.6 Validation Errors

Validation failures shall clearly identify invalid input.

Validation error information is returned in `errorSources`:

- `path`: the field path (string or number)
- `message`: a human-readable validation message

## 5.7 Business Errors

Business rule violations shall return meaningful error messages while avoiding exposure of internal implementation details.

Business errors should help API consumers understand why the requested operation could not be completed.

## 5.8 Empty Responses

Operations that do not return business data still use the standard success envelope.

The `data` field is `null` where appropriate. Implemented delete and logout operations return HTTP 200 with `data: null`; they do not return HTTP 204.

## 5.9 File Upload Responses

Endpoints accepting file uploads shall return standardized responses indicating upload status and any associated business resources created during processing.

## 5.10 Response Consistency Rules

All API endpoints shall:

- Use the standard response structure.
- Return meaningful status messages.
- Return appropriate HTTP status codes.
- Avoid exposing internal implementation details.
- Preserve backward compatibility for response contracts.

## 5.11 HTTP Status Codes

The implemented API commonly uses:

| Status Code               | Usage                                            |
| ------------------------- | ------------------------------------------------ |
| 200 OK                    | Successful retrieval or update                   |
| 201 Created               | Resource successfully created                    |
| 400 Bad Request           | Invalid request format or validation failure     |
| 401 Unauthorized          | Authentication required or failed                |
| 403 Forbidden             | Authenticated but insufficient permissions       |
| 404 Not Found             | Requested resource does not exist                |
| 409 Conflict              | Business conflict (for example, duplicate email) |
| 429 Too Many Requests     | Rate limit exceeded                              |
| 500 Internal Server Error | Unexpected server-side failure                   |

# 6. API Endpoints

## 6.1 Health

| Method | Endpoint | Description                   | Authentication Required |
| ------ | -------- | ----------------------------- | ----------------------- |
| GET    | /health  | Check API and database health | No                      |

The health endpoint returns `{ status, timeStamp, database }` directly, not the standard response envelope. It returns HTTP 200 when the database is connected and HTTP 500 when it is unavailable.

## 6.2 Authentication

### Purpose

The Authentication API manages user identity and account access.

It provides operations for account registration, authentication, account recovery, email verification, and session management.

### Endpoints

| Method | Endpoint                        | Description                                        | Authentication Required |
| ------ | ------------------------------- | -------------------------------------------------- | ----------------------- |
| POST   | /auth/register                  | Register a new account                             | No                      |
| POST   | /auth/login                     | Authenticate a user                                | No                      |
| POST   | /auth/verify-email              | Verify an email using a token                      | No                      |
| POST   | /auth/resend-verification-email | Request another verification email                 | No                      |
| POST   | /auth/refresh-token             | Rotate the refresh token and issue an access token | Refresh cookie          |
| POST   | /auth/logout                    | End the current refresh-token session              | Refresh cookie          |
| POST   | /auth/logout-all                | End all sessions for the current user              | Yes                     |
| POST   | /auth/change-password           | Change the current user's password                 | Yes                     |
| POST   | /auth/forgot-password           | Request password reset                             | No                      |
| POST   | /auth/reset-password            | Reset a password using an emailed token            | No                      |

### Business Rules

- Email addresses shall be unique.
- Email verification is required before accessing protected features.
- Password changes require an authenticated user.
- Password reset requires successful account verification.
- Authentication failures shall not expose sensitive account information.
- Registration requires `name`, `email`, and `password`; login requires `email` and `password`.
- Verification and password-reset tokens are supplied in the JSON request body.
- The current-user profile is available at `GET /profile/me`; there is no `GET /auth/me` endpoint.

### Future Endpoints

- Social authentication
- Multi-factor authentication
- Device management
- Session history

## 6.3 User Profile

### Purpose

The User Profile API manages the authenticated user's profile.

### Endpoints

| Method | Endpoint           | Description                      | Authentication Required |
| ------ | ------------------ | -------------------------------- | ----------------------- |
| GET    | /profile/me        | Retrieve current profile         | Yes                     |
| PATCH  | /profile/me        | Update current profile           | Yes                     |
| PUT    | /profile/me/avatar | Upload or replace profile avatar | Yes                     |
| DELETE | /profile/me/avatar | Remove profile avatar            | Yes                     |

### Business Rules

- Every user owns exactly one profile.
- Users may update only their own profile.
- Profile updates shall be validated before persistence.
- Profile details may include `firstName`, `lastName`, `phone`, and `address`.
- Avatar uploads use `multipart/form-data` with an `image` field containing JPEG, PNG, or WebP up to 5 MiB.
- Avatar images are stored in Cloudinary and replaced or removed images are cleaned up when possible.

## 6.4 Farms

### Endpoints

| Method | Endpoint        | Description               | Authentication Required |
| ------ | --------------- | ------------------------- | ----------------------- |
| POST   | /farms          | Create a farm             | Yes                     |
| GET    | /farms          | List current user's farms | Yes                     |
| GET    | /farms/{farmId} | Retrieve a farm           | Yes                     |
| PATCH  | /farms/{farmId} | Update a farm             | Yes                     |
| DELETE | /farms/{farmId} | Delete a farm             | Yes                     |

Farm creation requires `name`, `location`, `area`, and `areaUnit`. Updates accept one or more of those fields. Supported area units are `acre`, `hectare`, `bigha`, and `katha`.

## 6.5 Dashboard

### Purpose

The Dashboard API provides summarized information required by the AgriSmart dashboard.

### Endpoints

| Method | Endpoint   | Description                | Authentication Required |
| ------ | ---------- | -------------------------- | ----------------------- |
| GET    | /dashboard | Retrieve dashboard summary | Yes                     |

### Business Rules

- Dashboard data shall contain only information owned by the authenticated user.
- Dashboard responses should prioritize recent activity.
- The response includes the profile, farms, recent crop recommendations, recent disease reports, and recent conversations.

## 6.6 Crop Recommendation

### Purpose

The Crop Recommendation API manages crop recommendation requests and historical recommendation records.

### Endpoints

| Method | Endpoint                                 | Description                     | Authentication Required |
| ------ | ---------------------------------------- | ------------------------------- | ----------------------- |
| POST   | /crop-recommendations                    | Create a recommendation request | Yes                     |
| GET    | /crop-recommendations                    | Retrieve recommendation history | Yes                     |
| GET    | /crop-recommendations/{recommendationId} | Retrieve recommendation details | Yes                     |
| DELETE | /crop-recommendations/{recommendationId} | Delete a recommendation         | Yes                     |

### Business Rules

- Recommendations belong to the authenticated user.
- Recommendation history shall remain accessible.
- Recommendation requests shall be validated before processing.
- Create requests require `profileId` and `inputParameters`: `location`, `fieldArea`, `soilType`, `soilPh`, `nitrogen`, `phosphorus`, `potassium`, `averageTemperature`, and `annualRainfall`.
- Creation returns HTTP 201 with a record in `pending` state; processing runs asynchronously. Fetch the record or history to observe its result.

## 6.7 Disease Detection

### Purpose

The Disease Detection API manages crop image analysis and disease diagnosis history.

### Endpoints

| Method | Endpoint                      | Description                    | Authentication Required |
| ------ | ----------------------------- | ------------------------------ | ----------------------- |
| POST   | /disease-detection            | Submit crop image for analysis | Yes                     |
| GET    | /disease-detection            | Retrieve report history        | Yes                     |
| GET    | /disease-detection/{reportId} | Retrieve report details        | Yes                     |
| DELETE | /disease-detection/{reportId} | Delete a report                | Yes                     |

### Business Rules

- Reports belong to the authenticated user.
- Uploads accept JPEG, PNG, and WebP images up to 5 MiB.
- Reports shall preserve diagnosis history.
- Create requests use `multipart/form-data` with an `image` file and `profileId`.
- Creation returns HTTP 201 with a report whose processing is asynchronous; use report detail/history to check status.

## 6.8 AI Assistant

### Purpose

The AI Assistant API manages conversations and messages exchanged with the AgriSmart AI assistant.

### Endpoints

| Method | Endpoint                                | Description                         | Authentication Required |
| ------ | --------------------------------------- | ----------------------------------- | ----------------------- |
| POST   | /ai-assistant                           | Start a conversation                | Yes                     |
| GET    | /ai-assistant                           | Retrieve conversations              | Yes                     |
| GET    | /ai-assistant/{conversationId}          | Retrieve conversation details       | Yes                     |
| PATCH  | /ai-assistant/{conversationId}          | Update conversation title or status | Yes                     |
| DELETE | /ai-assistant/{conversationId}          | Delete a conversation               | Yes                     |
| POST   | /ai-assistant/{conversationId}/messages | Send a message                      | Yes                     |
| GET    | /ai-assistant/{conversationId}/messages | Retrieve conversation messages      | Yes                     |

### Business Rules

- Conversations belong to the authenticated user.
- Messages belong to exactly one conversation.
- Messages shall remain ordered chronologically.
- Conversation creation requires a `title` and may include `profileId`; sending a message requires `content`.

## 6.9 Notifications

### Endpoints

| Method | Endpoint                            | Description                          | Authentication Required |
| ------ | ----------------------------------- | ------------------------------------ | ----------------------- |
| GET    | /notification                       | List notifications (`page`, `limit`) | Yes                     |
| GET    | /notification/{notificationId}      | Retrieve one notification            | Yes                     |
| PATCH  | /notification/{notificationId}/read | Mark one notification as read        | Yes                     |
| PATCH  | /notification/read-all              | Mark all notifications as read       | Yes                     |
| DELETE | /notification/{notificationId}      | Delete one notification              | Yes                     |

## 6.10 Admin

### Purpose

The Admin API provides operational capabilities for managing the AgriSmart platform.

### Endpoints

| Method | Endpoint                     | Description                                                   | Authentication Required |
| ------ | ---------------------------- | ------------------------------------------------------------- | ----------------------- |
| GET    | /admin/dashboard/statistics  | Retrieve platform statistics                                  | Yes (Admin)             |
| GET    | /admin/ai-usage/statistics   | Retrieve AI usage statistics                                  | Yes (Admin)             |
| GET    | /admin/users                 | List users (supports search, role, status, page, limit)       | Yes (Admin)             |
| GET    | /admin/users/{userId}        | Retrieve user details                                         | Yes (Admin)             |
| PATCH  | /admin/users/{userId}/status | Update user status                                            | Yes (Admin)             |
| GET    | /admin/activity              | List admin audit activities (supports filters and pagination) | Yes (Admin)             |
| GET    | /admin/activity/{activityId} | Retrieve an admin audit activity                              | Yes (Admin)             |

### Business Rules

- Administrative endpoints require administrator privileges.
- The implementation currently authorizes the exact `admin` role; `super_admin` tokens are not accepted by admin routes.
- Administrative operations shall be audited.
- Administrators shall not bypass business validation rules.
- The current API does not expose `/admin/dashboard` or `/admin/reports`; use the routes listed above.

# 7. Error Handling

## 7.1 Purpose

This section defines the standard approach for reporting API errors.

The objective is to provide consistent, meaningful, and secure error responses while preventing exposure of internal implementation details.

## 7.2 Error Handling Principles

The API follows these error handling principles:

- Every failed API request shall return a standardized error response, except the health endpoint's documented database-down payload.
- Error messages shall be understandable by API consumers.
- Internal implementation details shall never be exposed.
- Validation errors shall clearly identify invalid input.
- Unexpected failures shall be logged for operational investigation.

## 7.3 Error Categories

The API distinguishes the following categories of errors:

| Category              | Description                       |
| --------------------- | --------------------------------- |
| Validation Error      | Invalid client input              |
| Authentication Error  | Missing or invalid authentication |
| Authorization Error   | Insufficient permissions          |
| Resource Error        | Requested resource not found      |
| Business Rule Error   | Operation violates business rules |
| Rate Limit Error      | Request limit exceeded            |
| Internal Server Error | Unexpected server-side failure    |

## 7.4 Error Response Principles

Application error responses shall:

- Use the standard response format.
- Include a human-readable message.
- Provide field-level validation details where applicable.
- Include `retryAfter` and the `Retry-After` header when a rate-limit delay is available.
- Avoid revealing internal stack traces or infrastructure details.

The health endpoint uses its documented health-status response when the database is unavailable. The error handler does not currently return a `traceId`; stack traces are included only in development.

## 7.5 Logging & Monitoring

Operational errors shall be logged to support:

- Troubleshooting
- Monitoring
- Incident response
- Performance analysis

Logging practices are implementation-specific and are defined within the system architecture.

# 8. Versioning Strategy

## 8.1 Purpose

API versioning enables the AgriSmart platform to introduce new capabilities while maintaining compatibility for existing clients.

## 8.2 Versioning Principles

The API follows these principles:

- Public APIs shall be versioned.
- Breaking changes require a new major version.
- Non-breaking enhancements may be introduced within the current version.
- Deprecated endpoints shall remain available for a defined transition period.

## 8.3 Version Format

API versions shall be included within the base URL.

Example:

```text
/api/v1
```

## 8.4 Deprecation Policy

Deprecated endpoints shall:

- Be clearly documented.
- Continue functioning during the deprecation period.
- Provide migration guidance where applicable.
- Be removed only after the defined lifecycle has ended.

## 8.5 Compatibility

Backward compatibility should be preserved whenever practical.

Breaking changes shall be minimized and communicated through version updates.

# 9. Rate Limiting

## 9.1 Purpose

Rate limiting protects the AgriSmart platform from excessive or abusive request volumes while ensuring fair resource usage for all clients.

## 9.2 Rate Limiting Principles

The API follows these principles:

- Public endpoints may have different limits than authenticated endpoints.
- Administrative endpoints may use stricter policies.
- AI-intensive operations may have additional protection.
- Rate limiting shall be applied consistently across supported clients.

## 9.3 Protected Operations

Operations that may require stricter limits include:

- User login
- Password recovery
- Email verification
- Crop recommendation requests
- Disease analysis requests
- AI assistant interactions

## 9.4 Client Behavior

When rate limits are exceeded:

- The request shall be rejected.
- A standardized error response shall be returned.
- Clients should retry according to the provided guidance.

## 9.5 Future Enhancements

Future improvements may include:

- User-based quotas
- Tiered API limits
- Adaptive rate limiting
- AI workload prioritization

# 10. Future API Evolution

## 10.1 Purpose

This section outlines potential future enhancements to the AgriSmart API while preserving the current architectural direction.

## 10.2 Planned Enhancements

Potential future capabilities include:

- Weather service integration
- Farm management APIs
- Notification APIs
- Crop history APIs
- Image management APIs
- AI feedback APIs
- Reporting and analytics APIs

## 10.3 Integration Opportunities

Future integrations may include:

- Government agricultural services
- IoT sensor platforms
- Satellite imagery providers
- Third-party weather providers
- Mobile push notification services

## 10.4 Evolution Principles

Future API development should:

- Preserve consistency with existing design principles.
- Minimize breaking changes.
- Maintain backward compatibility where practical.
- Follow the established authentication and response conventions.
- Introduce new capabilities through modular expansion.
