from scripts.content.dsl import *

DOCS = "https://support.microsoft.com/word"
LETTER_BRIEF = """# Practice brief: a professional business letter (fictional)

Scenario: You work for Harbour Street Community Training. Write to Ms Dana Whitfield (Riverside Library, 12 Mill Lane, Exampletown EX1 2AB) confirming a Teams and OneDrive workshop on 14 March at 10:00.

Include: sender address, date, recipient address, greeting, a clear opening line stating the purpose, two short paragraphs, a polite closing and your name.

Checklist
- Use one font (for example Calibri 11 pt) and left-aligned text
- Space between paragraphs set using paragraph spacing, not blank lines
- Subject line in bold
- Saved with a clear file name, for example Workshop-confirmation-letter.docx
- Spelling and grammar check run

All names and organisations are fictional.
"""
QUICK = """# Word quick reference (fictional training sheet)

- Styles: Home tab > Styles gallery. Use Heading 1, 2, 3 for structure.
- Paragraph spacing: Home > Paragraph settings (or Layout tab) rather than pressing Enter repeatedly.
- Bullets and numbering: Home tab > Bullets / Numbering.
- Tables: Insert > Table. Mark the first row as a header row for accessibility.
- Header and footer: Insert > Header / Footer. Page numbers: Insert > Page Number.
- Check accessibility: Review > Check Accessibility (name varies by version).

Buttons and menus vary between versions of Word. Use the Search box if you cannot find a command.
"""

COURSE = {
    "title": "Microsoft Word for Professional Documents", "slug": "word-professional-documents", "category": "Microsoft Word", "level": "intermediate", "minutes": 120,
    "summary": "Create clear, well-structured business documents: letters, agendas and reports with consistent formatting.",
    "description": "Learn how to build professional documents in Word using styles, headings, tables and page layout rather than manual formatting. You will practise realistic workplace documents (a business letter, a meeting agenda and a formatted report) and finish with a quality check, including basic accessibility.",
    "objectives": ["Create, save and name a new document", "Format text and paragraphs consistently", "Apply styles and headings to give a document structure", "Insert and format a simple table", "Add headers, footers and page numbers", "Check a finished document for quality and accessibility"],
    "prerequisites": "Basic computer use. Access to Word (desktop or web) is recommended for real-application practice.",
    "modules": [
        {"title": "Creating and formatting documents", "description": "Start well: create, save, format text and paragraphs.", "lessons": [
            {"title": "Creating and saving a document", "minutes": 12, "summary": "Start a document, choose a sensible file name and understand where it is saved.",
             "objectives": ["Create a blank document", "Choose a clear file name and location", "Explain why autosave and version history help"],
             "content": [
                 P("A professional document starts with good habits. Create the document, save it straight away with a meaningful name and keep it somewhere colleagues can find it."),
                 STEPS("Create and save a document (steps vary slightly by version)", "Open Word and choose Blank document.", "Select File, then Save As (or Save).", "Pick the location, such as OneDrive or a shared team folder.", "Use a descriptive name like Workshop-confirmation-letter and avoid names such as Document1 or final-final."),
                 CALL("info", "If a document is saved in OneDrive or SharePoint, autosave and version history are usually available, so you can recover earlier versions. Availability depends on your licence and settings.", "Autosave and version history"),
                 CALL("tip", "Put the date or version at the end of the file name only if your team does not use version history, for example Agenda-2026-03-14.")],
             "exercises": [SEQ("Order the steps: start a new document", "Put the steps in a sensible order for starting a document.", "Open Word and choose Blank document", "Save the document with a clear file name", "Type the main heading and the first paragraph", "Save again as you work or check autosave is on")],
             "quiz": QUIZ("Knowledge check: file basics", Q("Which file name is most helpful to colleagues?", ["Document1", "Workshop-confirmation-letter*", "final-final-2", "untitled"], "A descriptive file name tells people what the document is for."), TF("Saving a document in OneDrive can allow you to restore earlier versions.", True, "Version history is usually available for cloud-saved files, depending on your set-up."))},
            {"title": "Formatting text and paragraphs", "minutes": 18, "summary": "Use fonts, spacing and alignment consistently so documents look professional.",
             "objectives": ["Apply font, size and emphasis sensibly", "Set paragraph alignment and spacing", "Avoid using blank lines for spacing"],
             "content": [
                 P("Consistent formatting builds trust. Choose one body font and a small number of sizes, left-align body text and use paragraph spacing instead of pressing Enter to create gaps."),
                 TABLE(["Do", "Avoid"], ["One body font, 11 or 12 pt", "Many fonts and sizes in one page"], ["Bold for key terms or headings", "ALL CAPS and underlining for emphasis"], ["Left-aligned body text", "Justified text with large gaps"], ["Spacing set in Paragraph settings", "Blank lines made with Enter"]),
                 EXAMPLE("A memo uses Calibri 11 pt, 6 pt spacing after each paragraph and bold only for the subject line. It is easy to scan and every paragraph is spaced the same way."),
                 CALL("warning", "Underlined text looks like a hyperlink, and colour alone is not enough to show meaning. Use bold and clear wording instead.", "Accessibility")],
             "exercises": [CHECKLIST("Practice task: format a short memo", "Open any short document in Word and tick each item once you have done it. This check is self-assessed.", "Body text uses a single font and size", "Body text is left-aligned", "Spacing between paragraphs is set in Paragraph settings, not blank lines", "Only the subject line and key terms are bold")],
             "quiz": QUIZ("Knowledge check: formatting", Q("What is the best way to add space between paragraphs?", ["Press Enter twice", "Set spacing in paragraph settings*", "Add spaces at the end of lines", "Use a bigger font"], "Paragraph spacing keeps spacing consistent and is easier to adjust."), Q("Which choices make text easier to read? Select all that apply.", ["Left-aligned body text*", "A consistent font*", "Five different fonts", "All capitals"], "Consistency and alignment aid readability."))}]},
        {"title": "Structure with styles", "description": "Use styles and headings so your document has a clear outline.", "lessons": [
            {"title": "Styles, headings and lists", "minutes": 20, "summary": "Apply Heading styles and built-in lists to give your document a navigable structure.",
             "objectives": ["Apply Heading 1 and Heading 2 styles", "Explain why styles beat manual formatting", "Create bulleted and numbered lists"],
             "content": [
                 P("A style stores a set of formatting choices under one name, such as Heading 1. When you apply a style, the text looks the same everywhere and screen readers can announce it as a heading. If you later change the style, every heading updates at once."),
                 DIAGRAM("A simple report outline", "Title", "Heading 1: Introduction", "Heading 1: Findings", "Heading 2: Attendance", "Heading 2: Feedback", "Heading 1: Recommendations"),
                 STEPS("Apply a heading style", "Click in the line of text that should be a heading.", "On the Home tab, choose Heading 1 (or Heading 2) from the Styles gallery.", "Repeat for each section heading.", "Open the Navigation pane (View tab) to see your outline."),
                 CALL("tip", "Do not make a heading by making text bigger and bold. It looks like a heading but has no structure, so it will not appear in navigation or a contents list.", "Use the real heading style"),
                 H("Lists"), P("Use bullets when order does not matter and numbers when the order matters, such as steps. Use the Bullets and Numbering buttons rather than typing a dash or a number.")],
             "exercises": [CHECKLIST("Practice task: structure a report", "Use any multi-section document. Tick each item once you have done it in Word.", "The title uses the Title style", "Each main section uses Heading 1", "Sub-sections use Heading 2", "Steps use a numbered list and options use bullets", "The Navigation pane shows the outline correctly")],
             "resources": [RES("Word quick reference", "Where to find the key commands.", "word-quick-reference.md", QUICK)],
             "quiz": QUIZ("Knowledge check: styles", Q("Why use Heading styles instead of enlarging text manually?", ["They look nicer in print only", "They give structure that tools and screen readers can use*", "They stop spelling errors", "They save the file"], "Real headings create a navigable structure."), TF("Changing a style can update every paragraph that uses it.", True, "That is the main benefit of styles."))}]},
        {"title": "Tables and page layout", "description": "Present information in tables and set up the page.", "lessons": [
            {"title": "Working with tables", "minutes": 16, "summary": "Create a simple table for an agenda and keep it accessible.",
             "objectives": ["Insert a table and enter data", "Mark a header row", "Use a table only for tabular information"],
             "content": [
                 P("Use a table when information has rows and columns, such as an agenda with times, topics and owners. Do not use a table just to position text on the page."),
                 TABLE(["Time", "Item", "Lead"], ["10:00", "Welcome and aims", "Facilitator"], ["10:10", "Teams navigation demo", "Trainer"], ["10:40", "Practice and questions", "All"]),
                 STEPS("Insert and format a table", "Place the cursor where the table should go.", "Choose Insert, then Table, and pick the number of columns and rows.", "Type the headings in the first row.", "In Table settings, mark the first row as a header row.", "Keep cells simple: avoid merging cells where you can."),
                 CALL("warning", "Merged and split cells can confuse screen readers and make a table hard to edit. Keep tables simple.", "Accessibility")],
             "exercises": [SEQ("Order the steps: build an agenda table", "Put the steps for creating a meeting agenda table in order.", "Decide the columns: Time, Item, Lead", "Insert a table with three columns", "Type the headings in the first row", "Mark the first row as a header row", "Fill in the agenda rows")],
             "quiz": QUIZ("Knowledge check: tables", Q("When is a table appropriate?", ["To position a title in the centre", "To present data in rows and columns*", "To add a border", "To change fonts"], "Tables are for tabular data."), TF("Marking the first row as a header row helps screen reader users.", True, "A header row lets assistive technology announce column names."))},
            {"title": "Page layout, headers, footers and page numbers", "minutes": 16, "summary": "Set margins and orientation and add a header, footer and page numbers.",
             "objectives": ["Set margins and orientation", "Insert a header and footer", "Add page numbers"],
             "content": [
                 P("Page layout controls how the content sits on the page. Defaults are usually fine for business letters, but reports often need a header or footer so readers can find their place."),
                 STEPS("Add a header and page numbers", "Select Insert, then Header, and choose a style or Edit Header.", "Type the document title or organisation name.", "Select Insert, then Page Number and choose a position, such as bottom centre.", "Close the header and footer view and scroll to check each page."),
                 TABLE(["Setting", "Where to find it (varies by version)", "Typical use"], ["Margins", "Layout > Margins", "Normal margins for letters"], ["Orientation", "Layout > Orientation", "Landscape for wide tables"], ["Page numbers", "Insert > Page Number", "Reports of two or more pages"]),
                 CALL("tip", "Put a title page without a page number if your organisation prefers it by using the different first page option.")],
             "exercises": [SEQ("Order the steps: finish a report page", "Put these layout steps in a sensible order.", "Set margins and orientation", "Insert a header with the report title", "Insert page numbers in the footer", "Scroll through every page to check the layout")],
             "quiz": QUIZ("Knowledge check: layout", Q("Where would you usually find the command to add page numbers?", ["Insert tab*", "Review tab", "View tab only", "File > Print only"], "Page numbers are usually added from the Insert tab; names vary by version."), TF("A header can show the document title on every page.", True, "Headers repeat on each page."))}]},
        {"title": "Professional documents and quality checks", "description": "Put it all together and check quality.", "lessons": [
            {"title": "Letters, agendas and reports; final quality checks", "minutes": 30, "summary": "Create a business letter, meeting agenda and report, then run quality and accessibility checks.",
             "objectives": ["Structure a business letter correctly", "Use a consistent template for agendas and reports", "Run spelling, grammar and accessibility checks"],
             "content": [
                 H("A business letter"), P("A professional letter follows a predictable order: sender details, date, recipient details, greeting, purpose, body paragraphs, closing and name. State the purpose in the first sentence."),
                 DIAGRAM("Letter layout", "Sender address", "Date", "Recipient name and address", "Greeting: Dear Ms Whitfield,", "Opening line: purpose of the letter", "Body paragraphs", "Closing: Yours sincerely, then your name"),
                 H("Agendas and reports"), P("Use the same styles for every agenda or report so documents from one team look alike. An agenda lists time, item and lead. A report adds a title, headings, short paragraphs and a summary of recommendations."),
                 H("Quality checks before sending"),
                 STEPS("Final checks", "Run the spelling and grammar check.", "Check headings use real heading styles.", "Add alternative text to images and check the table has a header row.", "Run the built-in accessibility check and fix what it reports.", "Save, and consider exporting to PDF if you do not want the recipient to edit it."),
                 LINK("Official help: make Word documents accessible", "https://support.microsoft.com/en-us/office/make-your-word-documents-accessible-to-people-with-disabilities-d9bf3683-87ac-47ea-b91a-78dcacb3c66d"), LINK("Official help: Word", DOCS)],
             "exercises": [CHECKLIST("Practical assignment: professional business letter", "Download the brief, write the letter in Word and tick each item once you have done it. This check is self-assessed.", "The letter contains sender address, date, recipient address and greeting", "The opening line states the purpose", "Body text uses one font and paragraph spacing, not blank lines", "The subject line is bold", "Spelling and grammar check completed", "The file has a clear name and has been saved")],
             "resources": [RES("Business letter practice brief", "Fictional scenario and checklist.", "business-letter-brief.md", LETTER_BRIEF), RES("Word quick reference", "Where to find the key commands.", "word-quick-reference.md", QUICK)],
             "quiz": QUIZ("Knowledge check: quality", Q("Which is a good final check before sending a report?", ["Increase the font size", "Run spelling, grammar and accessibility checks*", "Add more colours", "Delete the headings"], "Checks catch errors and barriers."), Q("Which belong in a standard business letter? Select all that apply.", ["Date*", "Recipient address*", "A clip-art border", "Closing and sender name*"], "A letter follows a predictable structure."))}]},
    ],
    "final_quiz": QUIZ("Word for Professional Documents: final assessment",
                       Q("What is the main benefit of using Heading styles?", ["The text prints faster", "The document gets a structure that can be navigated and read by assistive technology*", "The file becomes smaller", "Spelling is corrected automatically"], "Heading styles create structure."),
                       Q("How should you create space between paragraphs?", ["Press Enter several times", "Use paragraph spacing settings*", "Use the Tab key", "Increase the margins"], "Paragraph spacing is consistent and adjustable."),
                       TF("A table should be used mainly to position text on the page.", False, "Tables are for data in rows and columns, not layout."),
                       Q("Where can you usually add page numbers?", ["Insert tab*", "Review tab", "Home > Font", "File > Close"], "Page numbers are inserted from the Insert tab (the exact name can vary)."),
                       Q("Which items belong in a standard business letter? Select all that apply.", ["Date*", "Greeting*", "Closing and name*", "Random clip art"], "A letter has a predictable order."),
                       Q("You are asked to send a report to a colleague who uses a screen reader. What should you check?", ["That all text is bold", "That headings are real styles, images have alternative text and tables have header rows*", "That text is justified", "That it is saved as a picture"], "These checks make the document usable with assistive technology.", scenario="You have finished a six-page report with headings, a table and two images."),
                       TF("Underlining text is the best way to emphasise it in a professional document.", False, "Underlined text looks like a link. Use bold and clear wording."),
                       Q("Which file name is best?", ["Doc1", "Workshop-confirmation-letter*", "new", "final-final-2"], "Descriptive file names help everyone find the right document."),
                       final=True, pass_percent=70, description="Eight questions. You need 70% to pass."),
}
