from scripts.content.dsl import *

DOCS = "https://support.microsoft.com/powerpoint"
BRIEF = """# Practice brief: a five-slide workplace presentation (fictional)

Scenario: You are presenting a 5-minute update on a new "Digital Skills Drop-in" service at Harbour Street Community Training.

Slides
1. Title: name of the service, your name, date
2. Why it matters: one key message and one supporting fact
3. What we offer: three short bullet points
4. Results so far: one simple chart (use sample numbers you invent)
5. Next steps: three actions with owners

Design rules
- One idea per slide, at most 30 words of body text
- Use the built-in layouts and a theme, no manual text boxes for titles
- Text at least 24 pt, strong contrast, no colour-only meaning
- Alt text on the chart; slide titles unique
- One subtle transition at most; no animation on the chart unless it helps explain

All names and numbers are fictional.
"""
ACCESS = """# PowerPoint accessibility checklist

- Every slide has a unique, meaningful title
- Built-in layouts are used so reading order is correct
- Images and charts have alternative text (decorative images marked as decorative)
- Text is large, contrast is strong and meaning is not conveyed by colour alone
- Tables have a header row and are simple
- Hyperlinks have meaningful text, not 'click here'
- Run the Check Accessibility tool (Review tab) and fix its findings

Menus vary by version of PowerPoint.
"""

COURSE = {
    "title": "Microsoft PowerPoint for Effective Presentations", "slug": "powerpoint-effective-presentations", "category": "Microsoft PowerPoint", "level": "beginner", "minutes": 110,
    "summary": "Plan and build clear, accessible slides, then present them with confidence.",
    "description": "Learn how to design presentations that communicate. You will plan a message, use layouts and themes, add text, images, tables and charts, apply transitions and animation sensibly, use presenter tools and check accessibility. The course finishes with a practical five-slide workplace presentation.",
    "objectives": ["Plan a short presentation around one clear message", "Use slide layouts and themes consistently", "Format text and add images, tables and charts", "Use transitions and animations sparingly and purposefully", "Use presenter tools while presenting", "Check a presentation for accessibility"],
    "prerequisites": "Basic computer use. Access to PowerPoint (desktop or web) is recommended.",
    "modules": [
        {"title": "Presentation fundamentals", "description": "Plan before you open the software.", "lessons": [
            {"title": "Planning an effective presentation", "minutes": 14, "summary": "Start with your audience and a single message.",
             "objectives": ["Identify the audience and purpose", "Write a one-sentence key message", "Sketch a simple slide outline"],
             "content": [
                 P("Good slides start before PowerPoint opens. Ask who the audience is, what they need to know or decide, and what single message you want them to remember."),
                 DIAGRAM("A simple planning flow", "Audience: who are they?", "Purpose: inform, persuade or decide?", "Key message in one sentence", "Outline: 3 to 5 slides", "Build and rehearse"),
                 EXAMPLE("Key message: 'Our drop-in sessions helped 120 staff feel more confident with Teams this quarter.' Each slide supports this: why it matters, what we offer, results, next steps."),
                 CALL("tip", "If a slide has more than one main idea, split it. Slides support the speaker, they are not a document.", "One idea per slide")],
             "exercises": [CHECKLIST("Practice task: plan your presentation", "Plan on paper or in a notes document and tick each item. This check is self-assessed.", "I know who the audience is", "I wrote my key message in one sentence", "I listed no more than five slide titles", "Each slide has one main idea")],
             "quiz": QUIZ("Knowledge check: planning", Q("What should you decide first?", ["The font", "The audience and the key message*", "The slide transition", "The theme colour"], "Content decisions come before design decisions."), TF("A slide should usually contain as much text as possible.", False, "Slides should be simple. Detail belongs in notes or handouts."))},
            {"title": "Slide layouts, themes and text", "minutes": 18, "summary": "Use built-in layouts and themes so slides are consistent and accessible.",
             "objectives": ["Choose an appropriate slide layout", "Apply a theme and use Slide Master basics", "Format text for readability"],
             "content": [
                 P("A layout decides where titles, text and content go. Built-in layouts such as Title Slide, Title and Content and Two Content also set the reading order for screen readers. A theme sets fonts and colours for the whole presentation."),
                 TABLE(["Layout", "Best for"], ["Title Slide", "Opening slide"], ["Title and Content", "A message with bullets, chart or table"], ["Two Content", "Comparisons"], ["Section Header", "Dividing sections"]),
                 STEPS("Set up a consistent look", "Choose Design and pick a theme with strong contrast.", "On the Home tab use Layout to pick a layout for each new slide.", "Use the title placeholder for every slide title.", "Keep body text at 24 pt or larger and limit bullets to three to five."),
                 CALL("warning", "Avoid drawing your own text boxes for titles. Text in a placeholder shows in the outline and is read in the correct order by assistive technology.", "Use placeholders")],
             "exercises": [SEQ("Order the steps: build a clean slide", "Put these steps in a sensible order.", "Pick a theme with strong contrast", "Add a slide using the Title and Content layout", "Type a clear title in the title placeholder", "Add three short bullets at 24 pt or larger")],
             "quiz": QUIZ("Knowledge check: layouts", Q("Why use built-in layouts?", ["They set placeholders and reading order*", "They add animations", "They compress images", "They change the file type"], "Layouts give consistent positions and reading order."), TF("Every slide should have a unique, meaningful title.", True, "Titles help navigation and accessibility."))}]},
        {"title": "Visuals and delivery", "description": "Add images, charts and movement thoughtfully, then present.", "lessons": [
            {"title": "Images, tables and charts", "minutes": 20, "summary": "Add visuals that support your message and are accessible.",
             "objectives": ["Insert an image and add alternative text", "Insert a simple chart", "Describe when to use a table"],
             "content": [
                 P("A visual should help the audience understand. Use a chart to show a comparison or trend, a table for exact values and an image only when it adds meaning."),
                 STEPS("Insert a chart", "Choose a layout with a content placeholder.", "Select Insert, then Chart, and pick a type such as column.", "Replace the sample data with your figures.", "Add a title that states the finding, for example 'Drop-in sessions doubled in March'.", "Add alternative text describing the chart's message."),
                 CALL("warning", "Alternative text should describe the point of the image, not just 'chart'. Mark purely decorative images as decorative.", "Alt text"),
                 CALL("info", "Check images are used legally. Use your own, or images from a source your organisation permits.", "Image rights")],
             "exercises": [CHECKLIST("Practice task: add a chart slide", "Do this in PowerPoint and tick each item. This check is self-assessed.", "My chart has a title stating the main finding", "The chart has axis labels or data labels", "I added alternative text to the chart", "I did not rely on colour alone to show meaning")],
             "quiz": QUIZ("Knowledge check: visuals", Q("What makes good alt text?", ["The word 'image'", "A short description of what the visual shows and why*", "The file name", "Nothing, alt text is optional for every image"], "Alt text should convey the meaning of the visual."), Q("Which is a good chart title?", ["Chart 1", "Drop-in sessions doubled in March*", "Data", "Untitled"], "A title that states the finding helps the audience."))},
            {"title": "Transitions and animations", "minutes": 12, "summary": "Use movement sparingly to guide attention.",
             "objectives": ["Apply a subtle transition", "Explain when animation helps", "Avoid distracting effects"],
             "content": [
                 P("A transition is how one slide changes to the next. An animation moves objects on a slide. Used sparingly they can guide attention; overused they distract and can cause problems for some viewers."),
                 TABLE(["Use", "Avoid"], ["One subtle transition such as Fade for the whole deck", "Different transitions on every slide"], ["Animate a list so points appear one at a time when it helps you pace the talk", "Spinning, bouncing or flashing effects"], ["Short durations", "Long effects that slow the talk"]),
                 CALL("warning", "Flashing or fast-moving content can be harmful to some people. Keep movement gentle and optional.", "Accessibility"),
                 CALL("tip", "If an animation does not help the audience understand, remove it.")],
             "exercises": [SEQ("Order the steps: add a sensible transition", "Put these steps in order.", "Select the first slide", "Open the Transitions tab and choose Fade", "Apply the transition to all slides if you want consistency", "Run the slideshow and check the timing")],
             "quiz": QUIZ("Knowledge check: movement", TF("It is best to use a different transition on every slide.", False, "Consistent, subtle transitions are better."), Q("When is animation useful?", ["Always, on every object", "To reveal points step by step when it helps explanation*", "To make slides longer", "To replace content"], "Animation is useful when it supports understanding."))},
            {"title": "Presenting professionally and the practical assignment", "minutes": 30, "summary": "Use presenter tools, rehearse and complete a five-slide workplace presentation.",
             "objectives": ["Use speaker notes and Presenter view", "Rehearse timing", "Complete a five-slide assignment and check accessibility"],
             "content": [
                 P("Presenter view lets you see your notes, the next slide and a timer while the audience sees only the current slide. Put detail in speaker notes, not on the slides."),
                 STEPS("Rehearse", "Add speaker notes under each slide.", "Start the slide show with Presenter view if you have a second screen or are sharing in a meeting.", "Practise aloud and time yourself.", "Cut anything that does not support your key message."),
                 H("Practical assignment"), P("Download the brief and create a five-slide presentation: title, why it matters, what we offer, results (chart) and next steps. Then run the accessibility checker."),
                 CALL("info", "Sharing a presentation in Teams or from a laptop can show different options depending on your set-up. Test your equipment before the session.", "Check your set-up"),
                 LINK("Official help: PowerPoint", DOCS), LINK("Official help: make PowerPoint presentations accessible", "https://support.microsoft.com/en-us/office/make-your-powerpoint-presentations-accessible-to-people-with-disabilities-6f7772b2-2f33-4bd2-8ca7-dae3b2b3ef25")],
             "exercises": [CHECKLIST("Practical assignment: five-slide workplace presentation", "Create the presentation in PowerPoint and tick each item once done. This check is self-assessed.", "The presentation has five slides matching the brief", "Every slide has a unique title in the title placeholder", "Body text is 24 pt or larger with strong contrast", "The chart has a clear title and alt text", "At most one subtle transition is used", "Speaker notes are added and I have rehearsed once", "The accessibility checker reports no errors")],
             "resources": [RES("Five-slide presentation brief", "Fictional scenario and design rules.", "five-slide-presentation-brief.md", BRIEF), RES("PowerPoint accessibility checklist", "Quick checks before you share.", "powerpoint-accessibility-checklist.md", ACCESS)],
             "quiz": QUIZ("Knowledge check: presenting", Q("Where should the extra detail you want to say go?", ["On the slide in small text", "In the speaker notes*", "On a separate hidden slide only", "Nowhere"], "Notes support you without cluttering slides."), TF("Rehearsing and timing yourself helps you cut unnecessary content.", True, "Rehearsal reveals what to cut."))}]},
    ],
    "final_quiz": QUIZ("PowerPoint for Effective Presentations: final assessment",
                       Q("What should you define before you start building slides?", ["The theme colour", "The audience and the key message*", "The transition", "The file name"], "Plan the message first."),
                       Q("Why use a title placeholder for slide titles?", ["It changes colour", "It supports navigation and reading order for assistive technology*", "It adds animation", "It reduces file size"], "Placeholders feed the outline and the reading order."),
                       TF("Alternative text should describe the meaning of an informative image.", True, "Alt text conveys the point of the visual."),
                       Q("Which approach to animation is best?", ["Animate everything", "Use few subtle effects that support understanding*", "Use flashing effects for emphasis", "Use a different effect on every slide"], "Subtle, purposeful movement is best."),
                       Q("Where should extra talking points go?", ["Speaker notes*", "Small print on the slide", "In the footer", "In the file name"], "Speaker notes keep slides clean."),
                       Q("Which chart title is most useful?", ["Chart", "Drop-in sessions doubled in March*", "Figure 1", "Data"], "State the finding."),
                       Q("A colleague's slides use red and green only to show good and bad results. What should you advise?", ["Nothing, colour is enough", "Add text labels or symbols as well as colour*", "Use brighter colours", "Remove all colour"], "Meaning should not depend on colour alone.", scenario="A results slide uses red and green circles with no text."),
                       Q("What is a sensible limit for bullets on a slide?", ["As many as fit", "Three to five short points*", "Twenty", "None, only paragraphs"], "Short, limited bullets are easier to read."),
                       final=True, pass_percent=70, description="Eight questions. You need 70% to pass."),
}
