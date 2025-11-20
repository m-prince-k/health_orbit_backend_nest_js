# Project Module Documentation

This document summarizes the key modules and services for Auth and Users in this project based on the current codebase.

## Modules Overview

- **AuthModule**
  - Imports: MailerModule, TypeOrmModule(User), PassportModule, JwtModule, UsersModule, PatientModule, AdminTemplateModule (via forwardRef), PassportModule.register({ defaultStrategy: 'bearer' })
  - Controllers: AuthController
  - Providers: AuthService, JwtStrategy, LocalStrategy, EmailVerificationService, MailService
  - Exports: AuthService, EmailVerificationService, MailService

- **UsersModule**
  - Imports: TypeOrmModule(User, DoctorSpecialization)
  - Controllers: UsersController
  - Providers: UsersService
  - Exports: UsersService

## Services

### AuthService

- **Location**: `src/modules/auth/auth.service.ts`
- **Dependencies**:
  - `Repository<User>` via `@InjectRepository(User)`
  - `UsersService`
  - `JwtService`
  - `EmailVerificationService`
  - `MailService`

- **Key Responsibilities**:
  - Validate user credentials and handle login flow
  - Issue JWT tokens
  - Registration with optional OTP flow
  - Password management (change, forgot, reset)
  - Logout (clears OTP-related fields)

- **Important Methods**:
  - `validateUser(email, password)`
    - Uses `UsersService.findByEmail` and entity instance method `validatePassword`.
    - Returns the full entity instance to preserve custom methods.
  - `login(loginDto)`
    - Validates credentials, checks suspension, issues JWT.
    - Conditional OTP behavior:
      - If `user.requiresAlwaysOtp()` -> sends login OTP via `EmailVerificationService`.
      - Else if global `OTP_ENABLE` is not enabled -> returns token/login response immediately.
      - Else if OTP is enabled globally and user is NOT admin -> sends OTP via `EmailVerificationService`.
      - Admin users can bypass OTP when global OTP is enabled.
  - `register(registerDto)`
    - Checks if email exists; creates user via `UsersService.create` with default flags.
    - Returns token and user payload.
    - If `OTP_ENABLE_REGISTER` is enabled and role is doctor -> triggers `EmailVerificationService.sendOtp`.
  - `refreshToken(user)`
    - Issues a new access token using `JwtService`.
  - `changePassword(userId, oldPassword, newPassword)`
    - Loads entity, validates old password, prevents reusing old password.
    - Assigns new password and persists via repository `save` to trigger hashing hooks.
  - `forgotPassword(email, captchaValue)`
    - Generates OTP, sets validity/expiry on user, persists.
    - Sends email via `MailService.sendResetPasswordOtp` and returns preview link (for dev/testing).
  - `resetPassword(email, password)`
    - Updates password and clears OTP fields; persists via `save`.
  - `logout(userId)`
    - Clears OTP fields and persists; returns confirmation message.

- **JWT Payload Structure**:
  - `{ sub: user.id, email: user.email || '', role_id: user.role_id }`

- **Environment Flags**:
  - `OTP_ENABLE` — toggles global OTP requirement on login.
  - `OTP_ENABLE_REGISTER` — toggles OTP requirement on registration (for doctors).

### UsersService

- **Location**: `src/modules/users/users.service.ts`
- **Extends**: `BaseService<User>`
- **Dependencies**:
  - `Repository<User>` via `@InjectRepository(User)`
  - `Repository<DoctorSpecialization>` via `@InjectRepository(DoctorSpecialization)`

- **Key Responsibilities**:
  - CRUD and additional domain logic for users
  - Specialized queries and reporting
  - Managing doctor specializations
  - Dynamic profile fields management

- **Important Methods**:
  - `update(id, data)`
    - If updating `password`, loads entity and uses `save` to trigger hashing hooks; otherwise delegates to `BaseService.update`.
  - `findByEmail(email)`, `findByUuid(uuid)`
  - `findByRole(role_id)`, `findByState(state_id)`
  - `updateLastActivity(userId)`
  - `suspendUser(userId, reason?)` / `unsuspendUser(userId)`
  - `verifyEmail(userId)`
  - `updateProfile(userId, updateUserDto)`
    - Prevents updating sensitive fields (`password`, `email`, `role_id`).
  - `getUsersWithPagination(page, limit, filters)`
    - Excludes admin users by default.
    - Supports filtering by role, state, createdBy, and search.
  - `getUsersStats()`
    - Returns total, active, suspended, and verified counts.
  - `getSuspendedUsers()`
    - Lists suspended non-admin users with selected fields.
  - `toggleSuspension(userId, currentUserId)`
    - Validations to prevent suspending admins and self.
    - Uses entity method `toggleSuspension()`.
  - `toggleOtpRequirement(userId)`
    - Toggles `always require OTP` using entity method `setOtpRequirement()`.
  - `updateSpecializations(userId, specializationIds)`
    - Clears previous and saves new `DoctorSpecialization` rows.
  - `getDoctorReport()`
    - Returns aggregated metrics per doctor using subqueries (transcription/summary counts, patient counts, last activity dates, organization name).
  - `saveOrUpdateFormSchema(userId, formSchema, fieldsToRemove)`
    - Merges new dynamic fields and removes specified ones, stored in `user.other_fields` (JSON).
  - `getDynamicFields(userId)`
    - Returns dynamic fields from the user or the organization they belong to.

## Entities Referenced

- `User` (with methods like `validatePassword`, `requiresAlwaysOtp`, `asCustomJson`, `toggleSuspension`, `setOtpRequirement`, flags like `is_suspended`, `email_verified`, etc.)
- `DoctorSpecialization` (fields include `specializationId`, `created_by_id`)

## Notes & Conventions

- Use `repository.save(entity)` instead of `update()` when you need entity lifecycle hooks (e.g., password hashing) to run.
- Admin users are excluded from many queries and have OTP bypass in certain flows.
- For OTP-related flows, `MailService` is used to send emails; in dev, an Ethereal preview URL may be returned.
- Pagination results include `users`, `total`, `page`, `limit`, and `totalPages`.

## Integration Points

- **Auth ↔ Users**: AuthService relies on UsersService for user retrieval and creation.
- **Auth ↔ Mail**: OTP and reset password emails are sent via MailService.
- **Users ↔ DoctorSpecialization**: UsersService maintains doctor specializations via its dedicated repository.

## Security Considerations

- Sensitive updates (password) must use `save` to trigger hashing.
- Prevent admins from being suspended or manipulated via standard endpoints.
- Avoid exposing sensitive fields in response payloads; prefer entity helpers like `asCustomJson(token)`.

