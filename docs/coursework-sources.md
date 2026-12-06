# Coursework description sources

Reviewed December 6, 2026. Instructor names supplied by Giovanni guided the search. Descriptions summarize course coverage, not independently verified personal accomplishments or completed assignments.

| Course | Evidence used | Coverage limitation |
| --- | --- | --- |
| CSC 2001 / Brian Jones | [Fall 2026 shared course outline](https://www.brinckerhoff.org/clements/2268-csc2001/index.html), learning outcomes and computing environment | This outline explicitly lists Brian Jones and Java 25. The portfolio avoids claiming a particular Java version or assignment completion. |
| CSC 1000 / Stephen Beard | [Cal Poly catalog](https://catalog.calpoly.edu/courses/csc/) | No public Beard section syllabus was found. Describes the catalog course, not a verified section schedule. |
| CIT 230 / Lina Shoshani | [CSN archived catalog, page 362](https://www.csn.edu/sites/default/files/pdf_file/0020/128612/2016-2017generalcatalogstudenthandbook.pdf#page=362); [current course listing mirror](https://www.coursicle.com/csn/courses/CIT/230/) corroborates the broad description | No public Shoshani syllabus found. Removed unsupported networking, JDBC, XML and client/server claims. The catalog provides only a broad advanced Java description. |
| CS 202 / Kevin Mess | [Fall 2025 instructor syllabus](https://bellagio.csn.edu/~kmess/syllabi/cs202-syllabus.pdf), pages 3 and 7–8 | Confirms C++ and the specific topics summarized. The visitor's exact enrollment term has not been independently checked. |
| CIT 130 / Lina Shoshani | [CSN archived catalog, page 360](https://www.csn.edu/sites/default/files/pdf_file/0020/128612/2016-2017generalcatalogstudenthandbook.pdf#page=360); [current course listing mirror](https://www.coursicle.com/csn/courses/CIT/130/) corroborates the description | Catalog scope, not a public instructor syllabus. |
| CIT 260 / Karen Coombs | [CSN archived catalog, page 362](https://www.csn.edu/sites/default/files/pdf_file/0020/128612/2016-2017generalcatalogstudenthandbook.pdf#page=362) | No public Coombs section syllabus found. Her public 2026 textbook announcement describes newer material; it was not assumed to apply to Giovanni's earlier class. Removed the unverified claim of a particular lifecycle project. |
| CIT 180 / Lina Shoshani | [CSN Jumpstart course descriptions](https://www.csn.edu/jumpstart) | No public Shoshani syllabus found. No longer specifies MySQL, because a database vendor was not established by this source. |
| CIT 129 / James Pristas | [CSN departmental syllabus, Eve Taghva, Spring 2023](https://bellagio.csn.edu/~etaghva/courses/cit129_syl_SP23_Etaghva.pdf), page 1; [CSN course description](https://www.csn.edu/jumpstart) | No public Pristas syllabus found. Uses common course learning outcomes; does not transfer Taghva's section-specific teaching language or assignments to Pristas. The visible source label says Department syllabus. |
| AP Computer Science A | [College Board course overview](https://apstudents.collegeboard.org/courses/ap-computer-science-a) | General course framework; no unverified teacher or exam-score claims. |

## Interface verification

Regular Playwright was used because the Browser plugin/browser skill was not available in the session. The existing project workflow was used without adding dependencies. Two focused browser tests passed: project cue visibility/click scrolling on desktop and mobile, reduced-motion behavior, contact heading size comparison, and keyboard expansion of a course with its source link. Actual screenshots were visually inspected. The production build and all 11 existing unit tests passed.
