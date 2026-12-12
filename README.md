<h1 align="center"><img src="assets/img/brand/favicon.png" alt="favicon" width="34"> Haleia Academy - Learning with you in mind :) </h1>

A free learning site with courses on a range of subjects, live at [novaraedu.org](https://novaraedu.org).

[![Work time](https://hackatime.hackclub.com/api/v1/badge/U0B7KLS4R9R/Cassetu/Haleia-Academy?color=77BBA2)](https://hackatime-badge.hackclub.com)

***

## Contents
- [Using the site](#using-the-site)
- [How courses are organized](#how-courses-are-organized)
- [Features](#features)
- [Where the content comes from](#where-the-content-comes-from)
- [Tech stack](#tech-stack)
- [Reporting issues and support](#reporting-issues-and-support)
- [Contributing](#contributing)
- [License](#license)

***

## Using the site

Open [novaraedu.org](https://novaraedu.org) and pick a course. You can do lessons as a guest, but a guest's progress is not saved to the server. To keep your progress and use it on other devices, sign in with Google or an emailed link. I only use your account to store that progress. The [privacy policy](https://novaraedu.org/html/privacy.html) has the details, and you can email me if you have questions.

Other pages: the [about page](https://novaraedu.org/html/about.html) and the [journal](https://novaraedu.org/html/journal.html), which is the changelog.

## How courses are organized

A course has sections, a section has subsections, and a subsection has lessons. You can be enrolled in up to 4 courses at a time, so each one gets real attention. That limit may change. Every course and section shows your progress.

## Features

*   Lesson types: reading documents, multiple choice, card sorting, image labeling, step-by-step multiple choice, and math problems where you type the answer.
*   Math is rendered with KaTeX.
*   Guest mode, so you can try a course without an account.
*   Paced mode, an optional setting that opens one lesson per course each day.
*   Practice sessions, plus a test for each section and one for the whole course.
*   Progress tracking for every lesson.

## Where the content comes from

I write every course by hand. No lesson is written by an AI. Each course lists its sources on its details page. Subject experts have not reviewed the courses yet, so mistakes are possible. If you find one, email me at **cassetunium@gmail.com** and I will fix it. Replies take 3 to 5 business days.

## Tech stack

*   Frontend: HTML, CSS and JavaScript, no framework
*   Sign-in: Firebase Authentication, with Google sign-in and email links
*   Progress storage: Cloud Firestore
*   Hosting: GitHub Pages
*   Math: KaTeX, hosted in this repository
*   Course pages: a GitHub Action generates a static page for each course in `course/`, so search engines can read them

## Reporting issues and support

Open an issue on the [GitHub repository](https://github.com/Cassetu/haleia-academy/issues) or email **cassetunium@gmail.com**. Replies take 3 to 5 business days. Please include:
*   What went wrong
*   The steps to reproduce it
*   Screenshots or console errors, if you have them

## Contributing

I am not taking contributions right now. Suggestions and feedback are welcome at **cassetunium@gmail.com**.

## License

The source code for this project is public for viewing and educational purposes only. Unauthorized copying, modification, distribution, or commercial use of this material without explicit written permission from the copyright holder is strictly prohibited.

*Copyright © 2026 Cassetu. All rights reserved.*