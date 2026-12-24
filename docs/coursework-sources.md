# Coursework description sources

Reviewed December 6, 2026. Instructor names supplied by Giovanni guided the search. Descriptions summarize course coverage, not independently verified personal accomplishments or completed assignments.

| Course | Evidence used | Coverage limitation |
| --- | --- | --- |
| CSC 2001 / Brian Jones | [Fall 2026 shared course outline](https://www.brinckerhoff.org/clements/2268-csc2001/index.html), learning outcomes and computing environment | This outline explicitly lists Brian Jones and Java 25. The portfolio avoids claiming a particular Java version or assignment completion. |
| CSC 1000 / Stephen Beard | [Cal Poly catalog](https://catalog.calpoly.edu/courses/csc/) | No public Beard section syllabus was found. Describes the catalog course, not a verified section schedule. |
| CIT 230 / Lina Shoshani | Supplied `CIT230_Spring2026 Syllabus Shoshani-3.docx`, Course Information and Learning Outcomes | Now confirms inheritance, polymorphism, graphical displays, basic animations and multimedia. No specific GUI toolkit is named, so none is claimed. |
| CS 202 / Kevin Mess | [Fall 2025 instructor syllabus](https://bellagio.csn.edu/~kmess/syllabi/cs202-syllabus.pdf), pages 3 and 7–8 | Confirms C++ and the specific topics summarized. The visitor's exact enrollment term has not been independently checked. |
| CIT 130 / Lina Shoshani | Supplied `CIT130_Fall25 SyllabusShoshani-7.docx`, Course Information and Learning Outcomes | Confirms classes/objects, control flow, data structures, modularization, files, errors, GUI components, style and documentation. |
| CIT 260 / Karen Coombs | Supplied `Fall_2025 CIT 260 Syllabus_Section 4001_Revised-1.pdf`, page 1 and tentative schedule on pages 5–6 | Supports SDLC, Agile tradeoffs, stakeholders, requirements, diagrams, Jira and Scrum activities. Curriculum coverage does not prove personal completion of every listed activity. |
| CIT 180 / Lina Shoshani | [CSN Jumpstart course descriptions](https://www.csn.edu/jumpstart) | No public Shoshani syllabus found. No longer specifies MySQL, because a database vendor was not established by this source. |
| CIT 129 / James Pristas | Supplied `CIT-129 Spring 2025 Syllabus R1.pdf`, pages 1–2 and 14–15 | Confirms Pristas, Python, RAPTOR, control flow, arrays/lists, functions, number systems, style and documentation. Replaces the other instructor's departmental outline used previously. |
| AP Computer Science A | [College Board course overview](https://apstudents.collegeboard.org/courses/ap-computer-science-a) | General course framework; no unverified teacher or exam-score claims. |

## Interface verification

The four supplied originals and their extracted contents stay in local storage. They are not published as downloadable portfolio assets. Their entries show instructor/term provenance as text instead of linking to obsolete catalog descriptions, another instructor's syllabus, or a local filesystem path. The other five entries retain their previous public sources. No instructor contact information, meeting links, account details or course policies are copied into the website.

Regular Playwright was used because the Browser plugin/browser skill was not available in the session. The existing project workflow was used without adding dependencies. Two focused browser tests passed: project cue visibility/click scrolling on desktop and mobile, reduced-motion behavior, contact heading size comparison, and keyboard expansion of a course with its source link. Actual screenshots were visually inspected. The production build and all 11 existing unit tests passed.
