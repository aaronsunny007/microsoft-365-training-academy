from scripts.content.dsl import *

DOCS = "https://support.microsoft.com/teams"
ETIQUETTE = """# Teams meeting etiquette checklist (fictional training sheet)

Before: read the agenda, test audio and camera, join a minute early.
During: mute when not speaking, use the raise hand feature, use chat for links, keep to time.
After: share notes and actions with owners and dates in the channel.

Features and names vary by version and organisation settings.
"""
SHARING = """# OneDrive and Teams sharing quick reference (fictional training sheet)

- Prefer sharing a link over attaching a copy, so everyone works on the same file.
- Choose the smallest audience that works: specific people before everyone in the organisation.
- Choose View or Edit deliberately. Use View when people only need to read.
- Use version history to see or restore earlier versions.
- Keep one version of each file in a clearly named folder.

Sharing options may be limited by your organisation's settings.
"""

COURSE = {
    "title": "Microsoft Teams and OneDrive Collaboration", "slug": "teams-onedrive-collaboration", "category": "Teams and OneDrive", "level": "beginner", "minutes": 120,
    "summary": "Communicate, meet and share files with confidence, and keep your digital workspace organised.",
    "description": "Learn how to find your way around Teams, choose between chat and channels, run and join effective meetings, share files safely and use OneDrive for storage, syncing and version history. All exercises are simulated: no real accounts or files are accessed.",
    "objectives": ["Navigate Teams and find chats, teams, channels and files", "Choose the right place to communicate: chat or channel", "Prepare for and join a meeting using good etiquette", "Share a file with the right people and permission level", "Explain how OneDrive syncing and version history work", "Organise files into a clear folder structure"],
    "prerequisites": "Basic computer use. A work or school account is needed only if you want to try the features in the real applications.",
    "modules": [
        {"title": "Teams navigation and communication", "description": "Find your way around and communicate in the right place.", "lessons": [
            {"title": "Navigating Teams", "minutes": 14, "summary": "Understand the main areas of Teams.",
             "objectives": ["Name the main areas of Teams", "Explain the difference between a team and a channel"],
             "content": [
                 P("Teams brings chat, meetings, files and apps together. A team is a group of people working together. Each team has channels, which are topics or workstreams. Chats are separate conversations with one or more people."),
                 DIAGRAM("Parts of Teams (names can vary by version)", "Activity: notifications and mentions", "Chat: private conversations", "Teams: your teams and their channels", "Calendar: meetings", "Files: documents you can access", "Search bar: find people, messages and files"),
                 TABLE(["Item", "What it is"], ["Team", "A group of people, such as Learning Support Team"], ["Channel", "A topic inside a team, such as Workshops"], ["Chat", "A private conversation outside channels"]),
                 CALL("info", "The layout changes with updates and device. Use the search bar and the app bar to find features if they have moved.", "Your Teams may look different"),
                 CALL("info", "This course uses a simulated environment. No real Teams account or organisational data is accessed.", "Simulation")],
             "exercises": [CHECKLIST("Practice task: explore Teams", "If you have access to Teams, open it and tick each item. This check is self-assessed.", "I found Chat, Teams and Calendar in the app bar", "I opened a team and looked at its channels", "I used the search bar to find a person or file", "I found my Files area")],
             "quiz": QUIZ("Knowledge check: Teams basics", Q("What is a channel?", ["A private chat", "A topic or workstream inside a team*", "A meeting recording", "A OneDrive folder"], "Channels organise a team's conversations."), TF("A team is a group of people working together.", True, "Teams contain people and channels."))},
            {"title": "Chat and channels: choosing where to communicate", "minutes": 16, "summary": "Decide when to use chat and when to post in a channel.",
             "objectives": ["Choose between chat and a channel", "Use @mentions and replies appropriately"],
             "content": [
                 P("Use a channel for conversation that the whole team may need later, such as workshop planning. Use chat for a quick, private conversation with one person or a small group."),
                 TABLE(["Situation", "Better place"], ["Workshop dates for the whole team", "Channel"], ["Quick question to one colleague", "Chat"], ["Decision others need to find later", "Channel post"], ["Private feedback", "Chat"]),
                 STEPS("Post a clear message in a channel", "Choose the correct channel.", "Start a new post with a clear subject line.", "Use @mention for the person who needs to act, not the whole team.", "Reply in the thread to keep conversations together."),
                 CALL("tip", "Keep sensitive information out of channels with many members. Share it only with the people who need it.", "Privacy")],
             "exercises": [CHECKLIST("Practice task: choose the right place", "Think of three recent messages you sent and tick each item. This check is self-assessed.", "I can name a message best suited to a channel", "I can name a message best suited to a private chat", "I know when to use an @mention", "I reply in threads to keep conversations tidy")],
             "quiz": QUIZ("Knowledge check: chat and channels", Q("Where should a decision that the whole team may need later be posted?", ["A private chat", "A channel*", "Your own notes", "A text message"], "Channel posts are visible to team members and searchable later."), Q("When should you @mention someone?", ["Every message", "When they need to see or act on it*", "Never", "Only for emergencies"], "Mention people when attention is needed."))}]},
        {"title": "Meetings", "description": "Run and join meetings well.", "lessons": [
            {"title": "Meetings and meeting etiquette", "minutes": 20, "summary": "Prepare, join and follow up on a Teams meeting.",
             "objectives": ["List the steps to schedule a meeting", "Describe good meeting etiquette"],
             "content": [
                 P("A good meeting has a purpose, an agenda and clear outcomes. In Teams you can schedule a meeting from the Calendar, invite people and share the agenda in the invite."),
                 STEPS("Schedule a meeting (steps vary by version)", "Open Calendar and choose New meeting.", "Add a title and the attendees.", "Set the date and time, then add the agenda in the details.", "Send the invitation."),
                 H("Etiquette"), TABLE(["Before", "During", "After"], ["Read the agenda; test audio and camera", "Mute when not speaking; use raise hand; use chat for links", "Share notes and actions with owners and dates"]),
                 CALL("info", "Recording, transcripts and captions depend on organisation settings. Tell attendees if a meeting is being recorded.", "Recording and captions"),
                 CALL("tip", "Captions help everyone, including people in noisy places and those who are deaf or hard of hearing.")],
             "exercises": [SEQ("Order the steps: schedule a meeting", "Put the steps for scheduling a meeting in order.", "Open Calendar and choose New meeting", "Add a title and invite attendees", "Choose the date and time", "Add the agenda to the details", "Send the invitation")],
             "resources": [RES("Teams meeting etiquette checklist", "Before, during and after a meeting.", "teams-meeting-etiquette-checklist.md", ETIQUETTE)],
             "quiz": QUIZ("Knowledge check: meetings", Q("Which is good meeting etiquette?", ["Keep your microphone on at all times", "Mute when not speaking*", "Share links by speaking them aloud only", "Skip the agenda"], "Muting reduces background noise."), Q("What should you do after a meeting? Select all that apply.", ["Share notes*", "Assign actions with owners and dates*", "Delete the invitation", "Nothing"], "Follow-up turns discussion into outcomes."))}]},
        {"title": "Files, OneDrive and collaboration", "description": "Share, sync and organise files.", "lessons": [
            {"title": "Sharing files in Teams", "minutes": 16, "summary": "Share a file in a channel or chat and choose the right access.",
             "objectives": ["Explain where files in Teams are stored", "Share a file with a link and choose view or edit"],
             "content": [
                 P("Files you share in a channel are stored with the team (in SharePoint). Files shared in a chat are usually stored in the sender's OneDrive. Where a file lives affects who can find it later and who controls access."),
                 TABLE(["Shared in…", "Usually stored in…"], ["A channel", "The team's file storage"], ["A chat", "The sender's OneDrive"]),
                 CALL("warning", "Before you share, check who will be able to open the file and whether it contains information that should not be seen by everyone.", "Check before you share"),
                 STEPS("Share a file", "Open the file location or choose Attach in your message.", "Choose Share, then select who can access the link.", "Pick View if people only need to read and Edit if they need to change it.", "Send, then confirm the right people can open it.")],
             "exercises": [SEQ("Order the steps: share a document safely", "Put these steps in the safest order.", "Check the file has no information that should not be shared", "Choose Share and select specific people", "Set View only", "Send the link and confirm the recipient can open it")],
             "quiz": QUIZ("Knowledge check: sharing", Q("Where are files shared in a channel usually stored?", ["On your desktop", "In the team's file storage*", "In an email", "Nowhere"], "Channel files are stored with the team."), TF("You should choose the smallest audience that meets the need.", True, "Share with specific people first."))},
            {"title": "OneDrive: storage, syncing and version history", "minutes": 18, "summary": "Understand cloud storage, sync and restoring earlier versions.",
             "objectives": ["Explain what syncing does", "Describe version history", "Recognise sensible storage practice"],
             "content": [
                 P("OneDrive stores your files online. Syncing keeps a folder on your computer in step with the online copy: when you change a file in one place the change appears in the other."),
                 DIAGRAM("How syncing works", "You edit a file in your OneDrive folder", "OneDrive uploads the change", "The online copy updates", "Your other devices download the update"),
                 H("Version history"), P("Version history keeps earlier copies of a file, so you can see what changed and restore an earlier version if someone makes a mistake. How long versions are kept depends on your organisation's settings."),
                 CALL("warning", "If you delete a file from a synced folder, it is also removed online. Recover it from the recycle bin if you act soon enough.", "Deleting synced files"),
                 CALL("tip", "Work on one shared copy rather than emailing attachments around. Fewer copies mean fewer mistakes.")],
             "exercises": [CHECKLIST("Practice task: version history", "If you have a work or school OneDrive, open a file you own and tick each item. This check is self-assessed.", "I can explain what syncing does", "I found the version history option for a file", "I know how to restore an earlier version", "I know deleted files can be recovered from the recycle bin for a limited time")],
             "quiz": QUIZ("Knowledge check: OneDrive", Q("What does version history let you do?", ["Edit files faster", "View and restore earlier versions*", "Send faster emails", "Hide files"], "It keeps earlier copies."), TF("Deleting a file from a synced folder only removes it from your computer.", False, "The deletion syncs and removes it online too."))},
            {"title": "Sharing permissions and organising your digital workspace", "minutes": 26, "summary": "Pick permissions, organise folders and collaborate well.",
             "objectives": ["Choose view or edit permission appropriately", "Design a simple folder structure and naming convention", "Describe best practice for collaboration"],
             "content": [
                 P("Permissions control what people can do with a file. View lets people read, Edit lets them change. Some links can also be limited by expiry date or password, depending on your organisation's settings."),
                 TABLE(["Permission", "Use when"], ["View", "People only need to read or review"], ["Edit", "People need to change the file, for example co-authoring a plan"], ["Specific people", "Only named colleagues should have access"]),
                 H("Organise your workspace"), DIAGRAM("An example folder structure", "Learning Support Team", "Workshops", "2026-03 Teams Workshop", "Materials and Registers"),
                 STEPS("Good habits", "Use clear folder names and keep the structure shallow.", "Name files with the purpose and date, such as Workshop-plan-2026-03.", "Keep one version in one place and share links.", "Review who has access to important folders regularly."),
                 CALL("info", "Co-authoring lets several people edit the same file at once. If two people edit the same text, the application may ask you to resolve conflicts.", "Working together"),
                 LINK("Official help: OneDrive", "https://support.microsoft.com/onedrive"), LINK("Official help: Teams", DOCS)],
             "exercises": [CHECKLIST("Practical assignment: organise a workspace", "Plan or build a simple structure for a team project and tick each item. This check is self-assessed.", "My folder structure has no more than three levels", "File names show purpose and date", "Only specific people have access to sensitive files", "View permission is used where editing is not needed", "I have a plan for who reviews access")],
             "resources": [RES("OneDrive and Teams sharing quick reference", "Sharing and organising tips.", "onedrive-sharing-quick-reference.md", SHARING)],
             "quiz": QUIZ("Knowledge check: permissions", Q("A colleague only needs to read a policy. Which permission should you choose?", ["Edit", "View*", "Owner", "None"], "Give the least permission that meets the need."), Q("Which are good habits? Select all that apply.", ["Share links instead of attachments*", "Use clear file names*", "Create ten levels of folders", "Keep many copies of one file"], "Fewer copies and clear names reduce confusion."))}]},
    ],
    "final_quiz": QUIZ("Teams and OneDrive: final assessment",
                       Q("Where should a decision the whole team will need later be posted?", ["A private chat", "A channel*", "A personal note", "A text message"], "Channel posts are visible and searchable."),
                       TF("Files shared in a channel are stored with the team.", True, "They are stored in the team's file storage."),
                       Q("Which permission should you give a colleague who only needs to read a document?", ["Edit", "View*", "Owner", "Full control"], "Use the least permission needed."),
                       Q("What does OneDrive version history allow?", ["Change a file's colour", "Restore earlier versions of a file*", "Send a file to everyone", "Block syncing"], "Version history keeps earlier copies."),
                       Q("Which are good meeting habits? Select all that apply.", ["Read the agenda*", "Mute when not speaking*", "Keep every notification on", "Share actions afterwards*"], "Preparation, muting and follow-up make meetings effective."),
                       Q("Your manager asks you to share a draft budget with two named finance colleagues who only need to review it. What should you do?", ["Attach a copy to a channel post", "Share a link with those two people with View permission*", "Make the link available to everyone in the organisation with Edit permission", "Email it to everyone"], "Share with specific people and the minimum permission.", scenario="The draft budget is saved in your OneDrive."),
                       TF("Deleting a file from a synced OneDrive folder only removes it from your computer.", False, "The deletion syncs and the online copy is removed too."),
                       Q("Which file name is most useful?", ["Doc1", "Workshop-plan-2026-03*", "new file", "final-final"], "Descriptive names with a date help everyone."),
                       final=True, pass_percent=70, description="Eight questions. You need 70% to pass."),
}
