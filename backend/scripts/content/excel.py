from scripts.content.dsl import *

ATT_HEAD = {"A1": "Employee", "B1": "Week 1", "C1": "Week 2", "D1": "Week 3", "E1": "Week 4"}
ATT_ROWS = [("Priya Nair", 5, 5, 4, 5), ("Tom Brennan", 4, 3, 5, 4), ("Aoife Gallagher", 5, None, 5, 5), ("Marcus Reid", 3, 4, 3, 2), ("Sana Malik", 5, 4, 5, 3)]


def _att(skip_last=False, extra=None):
    d = dict(ATT_HEAD)
    for r, row in enumerate(ATT_ROWS, 2):
        if skip_last and r == 6:
            d["A6"] = row[0]
            continue
        for c, v in zip("ABCDE", row):
            if v is not None:
                d[f"{c}{r}"] = v
    return d | (extra or {})


BUDGET = {"A1": "Department", "B1": "Budget (£)", "C1": "Actual spend (£)", "D1": "Variance (£)", "E1": "Status",
          "A2": "Facilities", "B2": 12000, "C2": 12850, "A3": "IT Support", "B3": 18000, "C3": 16400, "A4": "Learning and Development", "B4": 9500, "C4": 9500,
          "A5": "Communications", "B5": 7200, "C5": 8100, "A6": "Finance", "B6": 5000, "C6": 4300, "A7": "Total", "A9": "Departments over budget"}
SALES = {"A1": "Region", "B1": "Q1 (£)", "C1": "Q2 (£)", "D1": "Q3 (£)", "E1": "Q4 (£)", "F1": "Total (£)",
         "A2": "North", "B2": 42000, "C2": 45500, "D2": 39800, "E2": 51200, "A3": "South", "B3": 38000, "C3": 36500, "D3": 41200, "E3": 40300,
         "A4": "East", "B4": 29500, "C4": 31800, "D4": 33600, "E4": 35900, "A5": "West", "B5": 47000, "C5": 44200, "D5": 46100, "E5": 52800,
         "A6": "All regions", "A8": "Best region total"}

PRACTICE_ATT = "Employee,Week 1,Week 2,Week 3,Week 4\n" + "\n".join(",".join("" if v is None else str(v) for v in r) for r in ATT_ROWS) + "\n"
PRACTICE_BUDGET = "Department,Budget,Actual spend\nFacilities,12000,12850\nIT Support,18000,16400\nLearning and Development,9500,9500\nCommunications,7200,8100\nFinance,5000,4300\n"
PRACTICE_SALES = "Region,Q1,Q2,Q3,Q4\nNorth,42000,45500,39800,51200\nSouth,38000,36500,41200,40300\nEast,29500,31800,33600,35900\nWest,47000,44200,46100,52800\n"

REF = """# Excel quick reference (fictional training sheet)

| Task | Typical approach |
|---|---|
| Start a formula | Type = first |
| Add a range | =SUM(B2:B6) |
| Average a range | =AVERAGE(B2:B6) |
| Smallest / largest | =MIN(B2:B6)  /  =MAX(B2:B6) |
| Count numbers / non-empty cells | =COUNT(B2:B6)  /  =COUNTA(A2:A6) |
| Count empty cells | =COUNTBLANK(B2:E6) |
| Make a decision | =IF(C2>B2,"Over budget","Within budget") |
| Count matches | =COUNTIF(E2:E6,"Over budget") |

Menus and buttons vary between versions of Excel, so use the Help search box if a command is not where you expect it.
"""

DOCS = "https://support.microsoft.com/excel"

COURSE = {
    "title": "Microsoft Excel Fundamentals", "slug": "excel-fundamentals", "category": "Microsoft Excel", "level": "beginner", "minutes": 150,
    "summary": "Build confidence with workbooks, formatting, formulas, functions and charts using realistic workplace spreadsheets.",
    "description": "This beginner course teaches the Excel skills most office roles use every week. You will learn how a workbook is organised, how to enter and format data, "
                   "and how to use formulas and common functions to produce totals, averages and decisions. Each lesson has a short explanation, a worked example and practice. "
                   "Several lessons include an interactive spreadsheet lab, a safe simulation that checks your work and explains mistakes. The course ends with an assessment.",
    "objectives": ["Navigate a workbook and identify worksheets, rows, columns and cells", "Enter, edit and format data in a structured worksheet",
                   "Write formulas using cell references, SUM, AVERAGE, MIN, MAX, COUNT and IF", "Sort and filter a table to find relevant records",
                   "Create a basic chart and explain what it shows", "Interpret a finished spreadsheet and describe the result in plain English"],
    "prerequisites": "Basic computer use. Access to Excel (desktop or web) is helpful for the real-application practice but is not needed for the interactive lab.",
    "modules": [
        {"title": "Getting started with Excel", "description": "Find your way around the workbook and understand cells and worksheets.", "lessons": [
            {"title": "Understanding the Excel interface", "minutes": 12, "summary": "Name the main parts of the Excel window and know what each is for.",
             "objectives": ["Identify the ribbon, formula bar, name box, grid and sheet tabs", "Explain the difference between a workbook and a worksheet"],
             "content": [
                 P("Excel is a spreadsheet program. You use it to store information in a grid, then calculate, sort and chart that information. Whether you track attendance, budgets or sales, the same parts of the screen appear every time."),
                 DIAGRAM("The Excel window at a glance", "Ribbon: tabs and commands (Home, Insert, Formulas, Data)", "Name Box: shows the address of the selected cell, such as B3", "Formula bar: shows what is really inside the selected cell", "Grid: columns (letters) and rows (numbers) make up the cells", "Sheet tabs: switch between worksheets at the bottom of the window"),
                 H("Workbooks and worksheets"),
                 P("An Excel file is called a workbook. A workbook contains one or more worksheets (also called sheets), shown as tabs at the bottom. Use separate worksheets to keep related information tidy, for example one sheet per month."),
                 CALL("info", "The ribbon, menus and button names change a little between Excel for Windows, Mac and the web, and between versions. If you cannot find a command, use the Search or Tell Me box at the top of the window.", "Your screen may look different"),
                 STEPS("Try it in Excel", "Open Excel and choose Blank workbook.", "Click any cell and look at the Name Box. It shows the cell address.", "Type your name in the cell and press Enter.", "Click the cell again and look at the formula bar. This is where you will see formulas later.", "Click the plus icon next to the sheet tabs to add a worksheet."),
                 H("Key takeaways", 3), P("A workbook holds worksheets. A worksheet is a grid of cells. The Name Box tells you where you are and the formula bar tells you what is inside."),
                 LINK("Official help: Excel for Windows and Mac", DOCS)],
             "quiz": QUIZ("Knowledge check: the Excel window", Q("Which part of the Excel window shows the address of the selected cell?", ["The ribbon", "The Name Box*", "The sheet tabs", "The status bar"], "The Name Box sits to the left of the formula bar and shows the selected cell's address, for example B3."), TF("An Excel file can contain more than one worksheet.", True, "A workbook can hold many worksheets, shown as tabs at the bottom."))},
            {"title": "Working with cells and worksheets", "minutes": 18, "summary": "Select cells, understand cell references and enter your first calculation in the interactive lab.",
             "objectives": ["Use column letters and row numbers to name a cell", "Select a range of cells", "Enter a simple formula that uses cell references"],
             "content": [
                 P("Every cell has an address made of its column letter and row number. The cell where column B meets row 3 is B3. A group of cells is a range, written with a colon: B2:B6 means every cell from B2 down to B6."),
                 TABLE(["Reference", "Meaning"], ["B3", "A single cell: column B, row 3"], ["B2:B6", "A vertical range of five cells"], ["B2:E2", "A horizontal range across one row"], ["A1:E6", "A rectangular block of cells"]),
                 H("Formulas use cell references"), P("A formula always starts with an equals sign. Instead of typing numbers into a formula, point to the cells that hold them. When a number changes, the result updates automatically. This is the main reason spreadsheets are so useful."),
                 EXAMPLE("An order sheet has quantity in column B and unit price in column C. In D2 you type =B2*C2. If the quantity changes from 10 to 12, D2 recalculates without any further work.", "Worked example"),
                 CALL("tip", "Type = and then click the cell you want instead of typing its address. It is faster and avoids typing the wrong reference."),
                 TASK("Practice in the lab below", "Select cell D2 and type =B2*C2, then press Enter.", "Do the same in D3 using row 3.", "Press Check my work.")],
             "exercises": [XL("Your first formulas: order totals", "Enter formulas that multiply quantity by unit price.", "You are checking a small stationery order for your team.",
                              ["Each row shows an item, the quantity ordered and the price of one item.", "In D2, type a formula that multiplies B2 by C2.", "In D3, do the same for row 3.", "Press Check my work."],
                              {"A1": "Item", "B1": "Quantity", "C1": "Unit price (£)", "D1": "Line total (£)", "A2": "Pens (box)", "B2": 10, "C2": 1.5, "A3": "Notebooks", "B3": 4, "C3": 3.25},
                              [chk("d2f", "D2 contains a formula (starts with =)", "formula", "D2", fail_feedback="D2 should start with = so Excel calculates it."),
                               chk("d2v", "D2 shows 15", "value", "D2", expected=15, fail_feedback="D2 should multiply Quantity by Unit price: =B2*C2."),
                               chk("d3v", "D3 shows 13", "value", "D3", expected=13, fail_feedback="Check row 3: =B3*C3 gives 13.")], rows=8, cols=5)],
             "quiz": QUIZ("Knowledge check: cells and references", Q("What does B2:B6 refer to?", ["Only cell B2", "Five cells in column B from row 2 to row 6*", "Cells B2 and B6 only", "Row 2 across to column B"], "A colon joins the first and last cell of a range, so B2:B6 covers B2, B3, B4, B5 and B6."), Q("Why use cell references like B2 inside a formula instead of typing the numbers?", ["It makes the file smaller", "The result updates automatically when the numbers change*", "Excel does not allow typed numbers", "It changes the font"], "Formulas that point to cells recalculate when the data changes."))}]},
        {"title": "Entering, formatting and organising data", "description": "Create a clear, readable table and find the records you need.", "lessons": [
            {"title": "Entering and formatting data", "minutes": 18, "summary": "Enter data into a table, then use formatting to make it readable.",
             "objectives": ["Enter text and numbers into a worksheet", "Apply bold to a header row", "Explain why consistent data entry matters"],
             "content": [
                 P("A good spreadsheet is easy to read and easy to calculate with. Put one kind of information in each column, give every column a clear heading, and enter one record per row. Avoid blank rows and columns inside your data."),
                 TABLE(["Employee", "Week 1", "Week 2"], ["Priya Nair", "5", "5"], ["Tom Brennan", "4", "3"]),
                 H("Format for readability"), P("Formatting does not change the numbers, it changes how they look. Use bold for headings, adjust column widths so text is not cut off, and use number formats such as currency or percentage where they help. Do not rely on colour alone to carry meaning: add a text label as well."),
                 CALL("warning", "Type numbers as numbers. If you type '5 days' in a cell, Excel treats it as text and cannot add it up. Put the unit in the heading instead.", "Common mistake"),
                 EXAMPLE("Scenario: you are updating the weekly attendance sheet for a small team. Sana Malik's row is missing, so you add her figures and make the header row stand out."),
                 TASK("Do this in the lab", "Enter Sana Malik's attendance in row 6: Week 1 = 5, Week 2 = 4, Week 3 = 5, Week 4 = 3.", "Select A1:E1 and make the header row bold using the Bold button.", "Press Check my work.")],
             "exercises": [XL("Attendance sheet: enter and format data", "Enter missing data and format the header row.", "A fictional team attendance sheet records days attended out of 5 in each week.",
                              ["Sana Malik's row is incomplete. Enter her weekly figures in B6 to E6: 5, 4, 5, 3.", "Select the header row A1:E1 and press the Bold button (B) in the toolbar.", "Press Check my work."],
                              _att(skip_last=True),
                              [chk("b6", "Sana's Week 1 (B6) is 5", "value", "B6", expected=5), chk("c6", "Sana's Week 2 (C6) is 4", "value", "C6", expected=4), chk("d6", "Sana's Week 3 (D6) is 5", "value", "D6", expected=5),
                               chk("e6", "Sana's Week 4 (E6) is 3", "value", "E6", expected=3), chk("hdr", "Header row A1:E1 is bold", "bold", "A1:E1", fail_feedback="Select A1:E1, then press the Bold (B) button.")], rows=10, cols=6)],
             "resources": [RES("Attendance practice data (CSV)", "Open in Excel to repeat the exercise on a real workbook.", "attendance-practice.csv", PRACTICE_ATT)],
             "quiz": QUIZ("Knowledge check: entering data", Q("Which is the best way to record attendance of 5 days?", ["Type '5 days' in the cell", "Type 5 and put 'Days attended' in the column heading*", "Type five", "Leave the cell empty"], "Numbers should be stored as numbers so Excel can calculate with them. Put the unit in the heading."), TF("Formatting a cell in bold changes the value stored in the cell.", False, "Formatting changes appearance only, not the stored value."))},
            {"title": "Organising data: sorting and filtering", "minutes": 14, "summary": "Put records in order and show only the rows you need.",
             "objectives": ["Describe what sorting and filtering do", "Put the steps for applying a filter in the correct order"],
             "content": [
                 P("Sorting rearranges rows into an order, for example from largest to smallest. Filtering hides the rows that do not match your criteria, without deleting them. Both work best when your data has a single header row and no blank rows."),
                 STEPS("Filter a table in most versions of Excel", "Click any cell inside your data.", "Choose the Data tab and select Filter. Arrow buttons appear in the header row.", "Click the arrow on the column you want to filter.", "Tick the values to show, then confirm. Other rows are hidden, not deleted."),
                 CALL("tip", "To undo a filter, open the same arrow and choose to clear the filter. Your hidden rows return.", "Filters are reversible"),
                 CALL("info", "Sorting a single column on its own can scramble records, because the other columns stay put. Always sort the whole table so each row stays together."),
                 TASK("Now arrange the steps", "Use the step sorter below to put the filtering steps in order.")],
             "exercises": [SEQ("Order the steps: filter a budget table", "You want to see only the departments marked 'Over budget'. Put the steps in the correct order.",
                               "Click any cell inside the budget table", "Select Data, then Filter to show the header arrows", "Open the arrow on the Status column", "Tick only 'Over budget' and confirm", "Check that the other rows are hidden, not deleted")],
             "quiz": QUIZ("Knowledge check: sort and filter", Q("What happens to rows that do not match a filter?", ["They are deleted", "They are hidden from view*", "They move to a new sheet", "They turn grey"], "A filter hides non-matching rows. They return when the filter is cleared."), TF("You should sort only one column of a table on its own.", False, "Sorting one column separates values from their records. Sort the whole table."))}]},
        {"title": "Formulas and functions", "description": "Use formulas and common functions to total, average, count and decide.", "lessons": [
            {"title": "Basic formulas: SUM, AVERAGE and COUNTBLANK", "minutes": 22, "summary": "Total, average and check for missing values in an attendance sheet.",
             "objectives": ["Use SUM and AVERAGE on a range", "Copy a formula down a column", "Use COUNTBLANK to find missing entries"],
             "content": [
                 P("A function is a ready-made formula. SUM adds numbers, AVERAGE finds the mean and COUNTBLANK counts empty cells. Each takes a range inside brackets."),
                 TABLE(["Function", "What it does", "Example"], ["SUM", "Adds the numbers in a range", "=SUM(B2:E2)"], ["AVERAGE", "Mean of the numbers in a range", "=AVERAGE(B2:E2)"], ["COUNTBLANK", "Counts empty cells", "=COUNTBLANK(B2:E6)"]),
                 CALL("warning", "AVERAGE ignores empty cells. If a value is missing, the average is calculated from the numbers that are there, so it can look better or worse than reality. Always check for gaps before trusting an average.", "Watch out"),
                 H("Interpreting the result"), P("A formula gives you a number, but you still have to explain it. For attendance: a total shows how many days someone attended, an average shows a typical week, and the count of blanks shows how much of the data is missing."),
                 TASK("Do this in the lab", "In F2 enter =SUM(B2:E2) and fill it down to F6 by typing the matching formula in each row.", "In G2 enter =AVERAGE(B2:E2).", "In B8 enter =COUNTBLANK(B2:E6) to count missing values.", "Look at Aoife's row. Her average is high but one week is missing. What does that tell you?")],
             "exercises": [XL("Attendance totals and missing values", "Calculate totals and averages, and count missing entries.", "The attendance sheet has one missing value. Calculate totals and find it.",
                              ["In F2 type =SUM(B2:E2). Type the matching SUM formula in F3 to F6.", "In G2 type =AVERAGE(B2:E2).", "In B8 type =COUNTBLANK(B2:E6) to count missing entries.", "Press Check my work."],
                              _att(extra={"F1": "Total days", "G1": "Average", "A8": "Missing entries"}),
                              [chk("f2fn", "F2 uses the SUM function", "function", "F2", function="SUM", fail_feedback="Use =SUM(B2:E2) in F2."), chk("f2v", "F2 shows 19", "value", "F2", expected=19),
                               chk("fall", "F2:F6 all contain formulas", "formula", "F2:F6", fail_feedback="Type a formula in every cell from F2 to F6."), chk("f4v", "F4 (Aoife's total) shows 15", "value", "F4", expected=15),
                               chk("g2v", "G2 shows 4.75", "value", "G2", expected=4.75, fail_feedback="Use =AVERAGE(B2:E2)."), chk("b8fn", "B8 uses COUNTBLANK", "function", "B8", function="COUNTBLANK"),
                               chk("b8v", "B8 shows 1 missing entry", "value", "B8", expected=1)], rows=10, cols=7)],
             "resources": [RES("Excel quick reference", "One-page list of the functions used in this course.", "excel-quick-reference.md", REF)],
             "quiz": QUIZ("Knowledge check: functions", Q("Which formula adds the values in B2 to E2?", ["=ADD(B2:E2)", "=B2:E2", "=SUM(B2:E2)*", "=TOTAL(B2,E2)"], "SUM adds every number in the range."), Q("A column has 4 numbers and 1 blank cell. What does AVERAGE do with the blank?", ["Counts it as zero", "Ignores it*", "Returns an error", "Counts it as 1"], "AVERAGE ignores empty cells, so the result is based only on the numbers present."))},
            {"title": "Common functions: MIN, MAX, COUNT and IF", "minutes": 25, "summary": "Make decisions with IF and count matches in a departmental budget.",
             "objectives": ["Use MIN, MAX, COUNT and COUNTA", "Write an IF formula that returns text", "Identify overspending in a budget"],
             "content": [
                 P("MIN and MAX find the smallest and largest value. COUNT counts cells that contain numbers and COUNTA counts cells that are not empty. IF lets a spreadsheet make a decision."),
                 H("The IF function"), P("IF has three parts: a test, the result if the test is true and the result if it is false."),
                 EXAMPLE("=IF(C2>B2,\"Over budget\",\"Within budget\") compares actual spend in C2 with budget in B2. If C2 is larger the cell shows Over budget, otherwise Within budget. Text inside a formula goes in double quotes.", "Reading an IF formula"),
                 TABLE(["Symbol", "Meaning"], [">", "greater than"], ["<", "less than"], [">=", "greater than or equal to"], ["=", "equal to"], ["<>", "not equal to"]),
                 H("Counting matches with COUNTIF"), P("COUNTIF counts the cells in a range that meet a condition, for example =COUNTIF(E2:E6,\"Over budget\") counts how many departments are over budget."),
                 CALL("tip", "Variance is actual minus budget. A positive variance means overspending."),
                 TASK("Do this in the lab", "In D2 enter =C2-B2 for the variance.", "In E2 enter the IF formula shown above, then do E3 to E6 by editing the row numbers.", "Total the actual spend in C7 using SUM.", "Count the departments over budget in C9.")],
             "exercises": [XL("Departmental budget check", "Use IF and SUM to find overspending.", "Fictional departments have a budget and an actual spend. Find which are over budget.",
                              ["In D2, calculate variance with =C2-B2.", "In E2, write =IF(C2>B2,\"Over budget\",\"Within budget\"). Repeat for E3 to E6.", "In B7, total the budget with SUM. In C7, total the actual spend.", "In C9, count the departments over budget with COUNTIF.", "Press Check my work."],
                              BUDGET,
                              [chk("d2", "D2 (Facilities variance) shows 850", "value", "D2", expected=850), chk("e2fn", "E2 uses IF", "function", "E2", function="IF"), chk("e2v", "E2 shows Over budget", "value", "E2", expected="Over budget"),
                               chk("e3v", "E3 shows Within budget", "value", "E3", expected="Within budget"), chk("b7", "B7 total budget is 51700", "value", "B7", expected=51700), chk("c7", "C7 total actual spend is 51150", "value", "C7", expected=51150),
                               chk("c9", "C9 counts 2 departments over budget", "value", "C9", expected=2, fail_feedback="Use =COUNTIF(E2:E6,\"Over budget\") once column E is complete.")], rows=11, cols=6, widths={"A": 24})],
             "resources": [RES("Budget practice data (CSV)", "Repeat the exercise in Excel.", "budget-practice.csv", PRACTICE_BUDGET)],
             "quiz": QUIZ("Knowledge check: IF and counting", Q("In =IF(C2>B2,\"Over\",\"OK\"), what is shown when C2 is smaller than B2?", ["Over", "OK*", "An error", "Nothing"], "The test C2>B2 is false, so IF returns the third part."), Q("Which functions count cells? Select all that apply.", ["COUNT*", "COUNTA*", "SUM", "MAX"], "COUNT counts numbers and COUNTA counts non-empty cells. SUM and MAX calculate values."))}]},
        {"title": "Charts and workplace exercises", "description": "Present results visually and apply everything to realistic tasks.", "lessons": [
            {"title": "Charts and visualisation", "minutes": 22, "summary": "Total sales by region, create a chart and say what it shows.",
             "objectives": ["Choose a suitable chart type", "Create a column chart from a range", "Describe the message of a chart"],
             "content": [
                 P("A chart turns numbers into a picture. Choose the chart that matches your message."),
                 TABLE(["You want to…", "Consider"], ["Compare values across categories", "Column or bar chart"], ["Show change over time", "Line chart"], ["Show parts of a whole (few categories)", "Pie chart, with care"]),
                 STEPS("Create a chart in most versions of Excel", "Select the cells you want to chart.", "Choose the Insert tab and pick a chart type, for example Clustered Column.", "Add a clear title and label the axes.", "Check that the chart still makes sense to someone seeing it for the first time."),
                 CALL("warning", "Do not use colour alone to show meaning. Add data labels or a legend, and describe the key finding in words so everyone can use it.", "Accessibility"),
                 H("Interpret the result"), P("A chart needs a sentence under it: what is the main point? For example, 'West had the highest total sales, followed by North.'"),
                 TASK("Do this in the lab", "Total each region in F2 to F5 using SUM and add the grand total in F6.", "In B8 use MAX to find the best region total.", "Select the totals F2:F5 and press Create chart.")],
             "exercises": [XL("Sales performance and chart", "Total sales, compare regions and chart the result.", "Four fictional regions reported quarterly sales. Compare their yearly totals.",
                              ["In F2, total North with =SUM(B2:E2). Do the same for F3 to F5.", "In F6, add the four region totals with SUM.", "In B8, use MAX to find the best region total.", "Select F2:F5 and use Create chart (column).", "Press Check my work."],
                              SALES,
                              [chk("f2fn", "F2 uses SUM", "function", "F2", function="SUM"), chk("f2", "F2 (North total) is 178500", "value", "F2", expected=178500), chk("f5", "F5 (West total) is 190100", "value", "F5", expected=190100),
                               chk("f6", "F6 (all regions) is 655400", "value", "F6", expected=655400), chk("b8", "B8 uses MAX and shows 190100", "value", "B8", expected=190100), chk("b8fn", "B8 uses MAX", "function", "B8", function="MAX"),
                               chk("chart", "A column chart of F2:F5 has been created", "chart", "F2:F5", range="F2:F5", types=["column", "bar"], fail_feedback="Select F2:F5, choose Column or Bar and press Create chart.")], rows=10, cols=7, chart=True)],
             "resources": [RES("Sales practice data (CSV)", "Repeat the exercise and build a real Excel chart.", "sales-practice.csv", PRACTICE_SALES)],
             "quiz": QUIZ("Knowledge check: charts", Q("Which chart type is usually best for comparing totals across four regions?", ["Column or bar chart*", "Pie chart with 20 slices", "Line chart of unrelated categories", "No chart is possible"], "Column and bar charts are the usual choice for comparing categories."), Q("Which region had the highest yearly total in the sales exercise?", ["North", "South", "West*", "East"], "West totals 190,100, ahead of North at 178,500.", scenario="Totals: North 178,500; South 156,000; East 130,800; West 190,100."))},
            {"title": "Workplace spreadsheet practice", "minutes": 30, "summary": "Apply your skills in real Excel using the practice files and a self-check.",
             "objectives": ["Combine formatting, formulas and a chart in one workbook", "Check your own work against clear criteria"],
             "content": [
                 P("Now repeat what you have learned in real Excel. Download the practice files in the panel on this page, open one in Excel and complete it. There are no real people or organisations in these files."),
                 STEPS("Suggested approach", "Open the CSV in Excel and save it as an Excel workbook (.xlsx).", "Format the header row and adjust the column widths.", "Add totals with SUM and a decision column with IF.", "Insert a chart and write one sentence describing what it shows.", "Check your work using the list below."),
                 CALL("info", "Real Excel is more flexible than the lab, so your steps may differ. What matters is that the result is correct, readable and explained.", "Your approach may differ"),
                 CALL("tip", "Final step: review. Ask whether a colleague could understand your sheet without you being there.")],
             "exercises": [CHECKLIST("Self-check: practice workbook", "Tick each item only when you have done it in Excel. This check is self-assessed.", "My header row is formatted and column widths show all text", "I used at least one SUM or AVERAGE formula with cell references", "I used an IF formula to label rows", "I created a chart with a title", "I wrote one sentence explaining what the chart shows", "I checked for missing or incorrectly typed values")],
             "resources": [RES("Excel quick reference", "Functions used in the course.", "excel-quick-reference.md", REF)],
             "quiz": None}]},
    ],
    "final_quiz": QUIZ("Excel Fundamentals: final assessment", Q("What does a formula in Excel always start with?", ["A colon", "An equals sign*", "A bracket", "A quote mark"], "Typing = tells Excel to calculate."),
                       Q("A cell contains =SUM(B2:B6). What does it show?", ["The count of cells", "The total of B2 to B6*", "The largest value", "The text 'SUM'"], "SUM adds the numbers in the range."),
                       TF("A workbook can contain more than one worksheet.", True, "Sheet tabs at the bottom let you switch between worksheets."),
                       Q("Which function shows how many cells in a range are empty?", ["COUNT", "COUNTA", "COUNTBLANK*", "MIN"], "COUNTBLANK counts empty cells."),
                       Q("In =IF(C2>B2,\"Over budget\",\"Within budget\"), which cell is being compared with B2?", ["A2", "C2*", "D2", "E2"], "The test compares C2 with B2."),
                       Q("What happens to rows hidden by a filter?", ["They are permanently deleted", "They are hidden and return when the filter is cleared*", "They move to a new sheet", "They are recoloured"], "Filtering hides rows, it does not delete them."),
                       Q("Which of these are good practice when presenting a chart? Select all that apply.", ["Give the chart a clear title*", "Rely on colour alone to show meaning", "Add a sentence explaining the main message*", "Use as many chart types as possible"], "Titles and a stated message help everyone understand. Colour alone excludes some readers."),
                       Q("A manager asks why an average attendance looks high. You notice a missing week for one person. What is the best response?", ["Ignore it, AVERAGE handles it correctly", "Explain that AVERAGE ignores blanks and check the missing value*", "Replace blanks with 10", "Delete the employee's row"], "AVERAGE ignores empty cells, so a missing value can distort the picture. Check the data first.", scenario="Aoife's Week 2 attendance is blank, but her average is 5."),
                       final=True, pass_percent=70, description="Eight questions. You need 70% to pass.", shuffle=False),
}
