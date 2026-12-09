# Access — Login Authentication System

OIBSIP Web Development · Level 2 · Task 4

A responsive front-end authentication demo built with HTML, CSS and vanilla JavaScript.

## Features

- Registration with username/email and password.
- Password validation: at least 8 characters and at least 1 number.
- Duplicate username/email detection (case-insensitive).
- Login with a generic incorrect-credentials message.
- Successful registration redirects automatically to the login page.
- Successful login opens a protected demo page.
- Protected page redirects unauthenticated visitors to login.
- Logout clears the current browser session.
- Passwords are salted and hashed with the browser Web Crypto API; raw passwords are not stored.
- Responsive desktop and mobile layouts.
- Roboto Flex and Roboto Mono typography, matching the Level 2 calculator.

## Project structure

```
Task4-LoginAuthentication/
├── register.html
├── login.html
├── protected.html
├── css/
│   └── style.css
├── js/
│   └── auth.js
└── README.md
```

## Run locally

Web Crypto is required for password hashing. Run the project from localhost or HTTPS (for example, use VS Code Live Server); opening files directly with `file://` may prevent the browser crypto API from working.

## Important security limitation

This is a learning exercise using browser storage, not production authentication. Users can inspect or modify localStorage/sessionStorage and bypass client-side checks. Password hashing in the browser does not make this a secure authentication system. Do not use real passwords or sensitive accounts. A production app must authenticate on a server over HTTPS, store password hashes using a password-specific algorithm such as Argon2id or bcrypt, and enforce protected routes server-side.
