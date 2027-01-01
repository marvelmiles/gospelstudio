import { APP_NAME } from "../../../app.config";
import { PLANS, PUBLIC_PLAN_LIST } from "../../contracts/billingContract";
import { ANIMATION_OPTIONS } from "../../lib/animation";
import { KEEP_ON_RESET_LIMITS } from "../../lib/keepOnReset";
import { MAX_PINNED_ITEMS } from "../../lib/pinning";

interface Faq {
  question: string;
  answer: string;
}

export interface FaqGroup {
  title: string;
  faqs: Faq[];
}

const GIGABYTE = 1024 ** 3;

const freeLimits = PLANS.free.limits;

const paidPlanNames = PUBLIC_PLAN_LIST.filter((plan) => plan.id !== "free")
  .map((plan) => plan.name)
  .join(", ")
  .replace(/, ([^,]*)$/, " and $1");

const animationNames = ANIMATION_OPTIONS.map((option) => option.label).join(
  ", ",
);

export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: "Getting started",
    faqs: [
      {
        question: `What is ${APP_NAME}?`,
        answer: `${APP_NAME} (also written Gospel Studio) is a church media application for displaying lyrics, hymns, Bible verses, sermon notes, pictures, and videos on projectors or TVs. Its Studio puts a camera, Bible verses, manuscripts and subtitles on the big screen together, and any phone, tablet or laptop can join it as a camera. It works offline, stores content on your device, and requires no installation.`,
      },
      {
        question: `Is ${APP_NAME} free?`,
        answer: `Yes. Anyone can open ${APP_NAME} and present songs, hymns, Bible verses, sermon notes, pictures and videos, build Studio scenes and use phones as cameras without paying or signing up. The Free plan also includes ${freeLimits.streaming.hoursPerMonth} hours of live streaming a month and ${freeLimits.storageBytes / GIGABYTE} GB of storage for your synced library. The ${paidPlanNames} plans add more streaming hours, storage and signed-in devices for churches that stream every week.`,
      },
      {
        question: `Is ${APP_NAME} an alternative to ProPresenter, EasyWorship or OpenLP?`,
        answer: `It does the same Sunday jobs: song lyrics and hymns, Bible verses, sermon notes, announcements, pictures and videos on a projector or TV, with a presenter view and keyboard control. The difference is that ${APP_NAME} runs in a web browser, so there is nothing to install, and it works on Windows, Mac, Linux, Chromebooks, tablets and phones. It also puts live phone cameras on screen with your slides and streams to YouTube and Facebook from the same place.`,
      },
      {
        question: "Which devices and computers does it run on?",
        answer: `Any computer with a modern browser such as Chrome, Edge, Firefox or Safari, on Windows, Mac, Linux or a Chromebook. Connect the projector or TV to the computer, open ${APP_NAME}, and press Go live to send the slides to that screen. Phones and tablets can run it too, and they make good live cameras for the Studio.`,
      },
      {
        question: "Do I need the internet?",
        answer: `No. Once the page has loaded one time, ${APP_NAME} works fully offline. You can also install it like a normal app. On a computer, click the Install icon in your browser's address bar. On a phone or tablet, choose "Add to Home Screen". It then opens in its own window. The only parts that use the internet are the one-tap connect for cameras and finding nearby devices in Share, and both have an offline option called Pair with a code.`,
      },
      {
        question: "How does the app update?",
        answer: `${APP_NAME} downloads a new version in the background and never reloads while you are working. When it is ready, a small message offers Update now or Later, and both always work. Update now first checks every open ${APP_NAME} tab and window for work a reload would interrupt, such as unsaved changes, a presentation, the big screen window, a recording, a live stream, an upload, a share or a camera that is on. If it finds any, the message names it so you can finish or close it and press Update now again. Otherwise every open tab reloads with the new version. Later hides the message and brings it back after 5, 15 and 30 minutes. After the third reminder, Later tells you how to update yourself: close every ${APP_NAME} tab and window, then open the app again.`,
      },
      {
        question: "Does it work on a phone or tablet?",
        answer:
          "Yes. Every page fits small screens. On a phone, the editors split into Slides, Edit and Style tabs, and any header icons that do not fit move into a menu. To send slides to a projector you still need a computer, but a phone makes a great camera for the Studio. Open the Share camera page on it and press Start sharing.",
      },
      {
        question: "How do I save my work?",
        answer:
          "Your changes are kept as a draft until you save them, so you can try things freely. The Save button turns blue when there is something to save, and Ctrl+S saves too. If you try to leave with unsaved work, the app asks you first. Ctrl+Z undoes a change and Ctrl+Y brings it back. If you change a song while it is already on the screen, press Ctrl+Shift+U to send your saved changes to the running presentation. Editors opened from the Studio work on that production's copy instead, with Update scene in place of Save.",
      },
      {
        question: "Does New Manuscript create something straight away?",
        answer:
          "No. It opens an empty editor, and nothing is added to your library until you save. If you leave without saving, you are asked first. If you did not type anything, nothing is left behind.",
      },
      {
        question: "How do I clear a search?",
        answer:
          "Click the small X on the right side of any search box, or press Escape while you are typing in it. The box empties and stays ready for you to type again.",
      },
    ],
  },
  {
    title: "Songs, sermons and slides",
    faqs: [
      {
        question: "How do I turn lyrics into slides?",
        answer: `Paste your lyrics, a hymn or a sermon outline into a manuscript, and ${APP_NAME} makes the slides for you. You can mark each part with a tag like [verse], [chorus], [bridge], [intro], [outro], [tag], [refrain] or [pre-chorus], and the slides get clean labels and numbers. [solo] counts as a verse. You can also give a part its own number, like [Verse 3], and the verses are put in the right order for you. Tags work without brackets too, so Verse 1, V1, 1st Verse, Chorus: and Bridge on a line of their own are all understood. If you do not use tags, a blank line between parts works too. Start the text with a line like HYMN: Amazing Grace or SERMON: The Good Shepherd and that line becomes the title and puts the manuscript in the right collection. If it only has a number, like HYMN 02, the line after it becomes the title. To make words bold, italic, underlined, crossed out or highlighted, select them and use the formatting bar.`,
      },
      {
        question: "Can I upload Word, PowerPoint or PDF files?",
        answer: `Yes. On the Manuscripts page press Upload, then choose files or a whole folder. ${APP_NAME} reads each file and makes a manuscript for every song or sermon it finds, even when one file holds many. The window lists every file with the titles found, and you can choose the format type for each one: Song for hymns and lyrics, or Sermon for paragraphs. Nothing is added until you press Create. Older .doc and .ppt files must be saved as .docx or .pptx first, and pages that were scanned come in as pictures because they hold no text.`,
      },
      {
        question: "Which files are read when I upload a folder?",
        answer:
          "The Word, PowerPoint and PDF files in the folder you choose, and the ones in the folders directly inside it. It goes no deeper than that: a folder inside one of those folders is not opened, and the window tells you how many files were left out. To add them, upload the folder that holds them. Other file types are skipped. Each file from an inner folder shows that folder's name in the list, and you can remove any file before you press Create.",
      },
      {
        question: "How should I write my file so every song is found?",
        answer:
          "Put each title in a heading, or on a line like HYMN: Amazing Grace. A number works too: write HYMN 02 with the title on the next line. In PowerPoint, put the title on the first slide of the song. Then mark the parts with Verse 1, Chorus or Bridge, with the words after them. You can repeat the title above each verse, because it is not shown as a lyric. If a title in the upload window looks wrong, fix it in the file and upload the file again, or rename the manuscript afterwards.",
      },
      {
        question: "What happens to the pictures in a file I upload?",
        answer:
          "They become backgrounds. If a song or sermon has one picture, it goes behind every slide. If it has several, each slide keeps its own, and a picture on a slide by itself goes behind the words that come next.",
      },
      {
        question: "What does Regenerate slides do?",
        answer:
          "Open a manuscript, press Text, change the words and press Regenerate slides. All the slides are built again from that text, so anything you set on a single slide is cleared: its own style, background, sound, notes, pictures and text boxes. If you uploaded a file with several pictures, the picture behind each slide is cleared too. A background set for the whole manuscript stays. To fix a word or two, type on the slide instead. If you regenerate by mistake, press Ctrl+Z.",
      },
      {
        question: "Why do slides sometimes split on their own?",
        answer: `Text starts at size 6, which people can read from the back of the room, and every slide keeps some space above and below the words. ${APP_NAME} works out how many lines fit at your text size. Anything that does not fit moves onto the next slide instead of getting squeezed. So if you make the text bigger, one slide may become two, and making it smaller joins them back. Slides you split, merged or copied by hand stay as they are, and so do slides with a picture, clip or text box on them. Ctrl+Z undoes any change.`,
      },
      {
        question: "Can I split, merge, copy or reorder slides?",
        answer:
          "Yes. Select a slide and use the buttons in the style panel beside it (the Style tab on a phone) to copy it, split it in two, join it with the next slide, or delete it. You can also right-click a slide (or press and hold on a phone) for the same options. Drag slides to change their order, and add a blank slide anywhere. You can place pictures, clips and text boxes anywhere on a slide, move them with the arrow keys, and remove them with Delete.",
      },
      {
        question: "Can I keep my favourite songs at the top?",
        answer: `Yes. Click the pin icon on a manuscript, a saved Bible passage, a picture or a video, and it stays at the top of that list. You can pin up to ${MAX_PINNED_ITEMS} items in each list. Click the pin again to unpin it.`,
      },
      {
        question: "What is a theme?",
        answer: `A theme is a saved look that you can use again and again. It holds the font, text color, size, background, slide animation and even background music. Choose a theme in a manuscript's settings and every slide takes on that look at once, so you do not have to style slides one by one. Any single slide can still have its own look. Open Manage themes from the header to create and edit themes. ${APP_NAME} comes with a few built-in themes. You can edit them but not delete them. Themes you make yourself can be edited or deleted at any time.`,
      },
      {
        question: "Can I change how slides move from one to the next?",
        answer: `Yes. You can choose from ${animationNames}. Set the animation for everything in Settings under Transitions, where you can also choose how long it takes. A theme or a manuscript can have its own animation, and so can a single slide: select the slide, pick an animation in the style panel, and press Preview animation to see it play.`,
      },
      {
        question: "How does auto-play work?",
        answer:
          "Turn on Auto-play in a manuscript's settings, a Bible passage's settings or a theme, then choose how many seconds each slide should stay on screen. The slides then move forward by themselves. Turn on the loop option too and the slideshow starts again from the first slide after the last one, which is great for announcements before a service. With auto-play off, slides only change when you move to the next one.",
      },
      {
        question: "Can I play background music during worship?",
        answer:
          "Yes. Add a sound to a whole manuscript, a theme or a single slide, and it plays softly while you present. Five instrumental tracks come with the app, you can upload your own, and you can use the sound from any of your videos. You can set the volume in Settings.",
      },
    ],
  },
  {
    title: "The Bible",
    faqs: [
      {
        question: "How do I show a Bible verse?",
        answer:
          "Open the Bible page and pick a book, a chapter and a verse. You can switch between the King James Version and the American Standard Version, or type a reference like John 3:16-18 in the Go to reference box. Click a verse to select it, and Ctrl-click another verse to select more. Then press Present to show it right away, or Edit to adjust the slides first. Double-clicking a verse shows just that verse. Save Passage keeps your selection as slides you can style and use again from the Saved tab.",
      },
      {
        question: "Can I shorten book names when I type a reference?",
        answer:
          "Yes. You can type the full name or a short form. John 3:16, Jn 3:16, Gen 1:1, Ps 23 and 1 Cor 13:4-7 all work. Even the first few letters of a book are enough, so Eccl finds Ecclesiastes. Capital letters, dots and spaces do not matter. Add a dash for a range of verses (John 3:16-18), or stop at the chapter (John 3) to open that chapter.",
      },
      {
        question: "Can the app read the Bible aloud?",
        answer:
          "Yes. Press Read chapter aloud at the top of the reader, or select some verses and press Read. While a passage is on the screen, press R to start or stop the reading. It uses the voice built into your device.",
      },
      {
        question: "Does the Bible work offline?",
        answer:
          "Yes, completely. Both translations are built into the app, so reading, searching and saved passages all work with no internet. The app never downloads verses from an online Bible service. The Bible Text & Licensing section further down explains where the text comes from.",
      },
    ],
  },
  {
    title: "Presenting",
    faqs: [
      {
        question: "How do I show my slides on a projector or TV?",
        answer: `Connect the projector or TV to your computer with an HDMI cable. In your computer's display settings, choose Extend, not Duplicate. Then open a song, Bible passage, picture or video, press Present and choose Go live. The first time, your browser asks if the site can manage windows. Choose Allow. ${APP_NAME} then shows the slides on the projector, while the controls and your notes stay on your laptop. If your browser cannot place the window for you, it opens on your laptop screen, and you can drag it onto the projector.`,
      },
      {
        question: "What is the difference between Go live and Preview here?",
        answer:
          "Go live sends the slides to the audience screen, such as a projector or TV. Preview here shows the slides only on your own screen, so you can check them without anyone else seeing. The shortcuts are Ctrl+Shift+Enter for Go live and Ctrl+Enter for Preview here.",
      },
      {
        question: "The projector screen is not full screen. How do I fix it?",
        answer: `The live window goes full screen by itself when you go live, if your browser allows it. Allowing ${APP_NAME} to use your screens, when the browser asks, lets it open straight on the projector in full screen. Otherwise, double-click anywhere on the big screen to fill it, or press F11. Double-click it again, or press F11 or Esc, to leave full screen. Double-clicking never highlights the words on the big screen.`,
      },
      {
        question: "How do I control the slides while presenting?",
        answer:
          "Use the arrow keys or Space to move between slides, P to pause, F for full screen, V to change how the picture fits the screen, + and - to zoom, 0 to reset the zoom, and I to show or hide the presenter bar. Drag the words or picture to move them while the background keeps filling the screen. You can drag on your own screen or on the big screen itself. While you are live, zooming and dragging on your own screen change only your view until you press Send zoom or Enter. To have the big screen follow every change at once, turn on Send zoom and dragging to the big screen straight away in Settings. To jump to a verse, hold Ctrl, type its number and let go (Ctrl+2 goes to Verse 2). Other parts have their own keys: Ctrl+C for Chorus, Ctrl+B for Bridge, Ctrl+I for Intro, Ctrl+O for Outro, Ctrl+P for Pre-Chorus, Ctrl+R for Refrain and Ctrl+T for Tag. Click the keyboard icon in the header to see every shortcut. If you use the floating presenter window, click it first so it hears your keys.",
      },
      {
        question: "Can I show a camera next to my slides?",
        answer:
          "Yes, in the Studio. Add a camera and a manuscript or passage to the same scene, place them where you like, and press GO LIVE. A presentation from the other pages always fills the screen with its own slides.",
      },
    ],
  },
  {
    title: "Pictures, videos and sounds",
    faqs: [
      {
        question: "Can I edit pictures, videos and sounds?",
        answer:
          "Yes, and your original file is never changed. For pictures you can change brightness, contrast and color, blur, rotate, flip, darken it so words on top are easier to read, and choose how it fits the screen. For videos you can cut the start and end, change the volume and speed, mute or loop, and adjust the colors. Sounds have their own editor for cutting and volume. Press Space to play and pause in the video and sound editors.",
      },
      {
        question: "Can I use my own colors or pictures as backgrounds?",
        answer:
          "Yes. In the Asset library you can upload your own pictures and videos, pick a color, or type your own color or gradient code. You can also upload a picture straight from any background list. Give each color a name so it is easy to find later. Videos play silently as moving backgrounds.",
      },
      {
        question:
          "Where do the pictures, videos and sounds in a list come from?",
        answer:
          "From everywhere in the app at once, so you never have to fetch anything first. A background list shows your backgrounds together with the pictures on your Images page and the clips on your Videos page, newest first. A sound list shows your sounds and the sound from any of your videos. In the Asset library, you can add anything from your Images and Videos pages as a background with one click, and the pencil opens its editor.",
      },
      {
        question:
          "If I edit a background inside one song, does it change everywhere?",
        answer:
          "No. There are two ways to edit a picture, video or sound. If you edit it from the Asset library or the Images and Videos pages, you change the file itself, and every new use starts from your changes. If you edit it from inside a manuscript, a passage or a single slide, the change only applies there. Everywhere else stays the same. The editor always tells you which one you are doing before you save.",
      },
      {
        question: "What comes built in, and what can I change?",
        answer: `${APP_NAME} comes with hymns, themes, background pictures, moving video backgrounds, colors and soft worship sounds, so you always have something to start with. Built-in items cannot be deleted. You can still edit the built-in hymns, themes, pictures and videos. Anything you add yourself is yours to edit or delete.`,
      },
      {
        question: "Can I put a built-in item back the way it was?",
        answer:
          "Yes. Open a built-in hymn or theme and press Reset to default in the top bar. It asks you to confirm first, and nothing changes until you save, so Ctrl+Z can still undo it. The picture, video and sound editors have a Reset all button that puts every change back to how the file started.",
      },
      {
        question: "What happens if I cancel an upload?",
        answer:
          "Cancel stops the upload and removes any files from that batch that were already added, so you never end up with half your files. Before saving, you can give each file a name so it is easy to find later. If you do not, it keeps its file name.",
      },
    ],
  },
  {
    title: "Studio",
    faqs: [
      {
        question: "What is the Studio?",
        answer: `It builds the projector screen out of layers, so the room can see a live camera, a Bible passage, a manuscript, images, videos, announcements, subtitles and a speaker's name at the same time. Each arrangement is a scene. You prepare a scene in the Preview, then press GO LIVE to show it on the Live screen.`,
      },
      {
        question:
          "How do I put the preacher and a Bible passage on the screen?",
        answer:
          "Open the Studio, press Choose camera and pick your webcam, capture card or a phone. Pick the layout called Camera with Bible passage, click the passage box, then press Find a passage and search for a reference such as John 3:16. Point at Present at the top and choose Go live to open the projector screen, then press GO LIVE.",
      },
      {
        question: "What is the difference between Preview and Live screen?",
        answer:
          "Preview is what you are preparing. Live screen is what everyone in the room sees right now. Nothing you change in the Preview reaches the room until you press GO LIVE, or Cut to switch straight away, so you can get the next scene ready during the service.",
      },
      {
        question: "Can I check a scene full screen before it goes live?",
        answer:
          "Yes. Point at Present at the top of the Studio and choose Preview. A new tab shows the scene exactly as GO LIVE would, filling the whole tab, while the room still sees the Live screen. If you change the scene afterwards, the tab shows an Update screen button. Press it to see your changes.",
      },
      {
        question:
          "Can I change the manuscript or verses without starting again?",
        answer:
          "Yes. Live controls sit under the GO LIVE button. Use them to step through the slides of a manuscript or passage, play or pause a video, or hide and show anything in the scene. The camera keeps running while you do. Zoom an item in or out with the zoom buttons on the Preview, the + and - keys or its Zoom slider, and 0 to reset it. While its scene is live, the zoom waits for GO LIVE, unless Send zoom and dragging to the big screen straight away is on in Settings. Then it shows on the Live screen at once, and Ctrl+Z puts it back on both. For a smaller remote, open the item's PiP window.",
      },
      {
        question: "Can I move what is on the big screen while it is live?",
        answer:
          "Yes. Drag the Live screen in the Studio to move everything in the scene except its background, which keeps filling the screen. The move waits on your screen with a Send move button, and the X puts it back. Turn on Send zoom and dragging to the big screen straight away in Settings to have the big screen follow as you drag. You can also drag on the big screen window itself, which moves it straight away. Centre puts everything back in its place, Ctrl+Z undoes a move, and the move stays when you press GO LIVE again for the same scene.",
      },
      {
        question: "How do I keep up with the preacher's next verse?",
        answer:
          "Just start typing anywhere in the Studio, with no need to click first. The bar under the Preview finds it: type rom 8 28, psalm 23, or 17 for verse 17 of the same chapter. You can also type words from the verse. The Preview changes as you type while the room still sees the last verse. Press Enter to show it on the Live screen, or Esc to put back what was there. Page Down moves the Preview to the next verse, and GO LIVE shows it to the room. To move the Live screen in one step, press Next, live in the bar. If the scene is not on the Live screen yet, Enter keeps the verse in the Preview until you press GO LIVE. Clicking a verse or slide in the bar only changes the Preview and highlights the item it belongs to, so you can see it before you press GO LIVE. If that item is behind something else, such as a full-screen camera, it is brought to the front. Hidden items are left out of the bar, and the bar is hidden when the scene shows no passage or manuscript.",
      },
      {
        question: "Can I find a slide or a song the same way?",
        answer:
          "Yes. If the scene shows a manuscript, type words you hear, a verse number or a title. Slides in the manuscript on screen come first, then your other manuscripts. Use the left and right arrow keys to pick another match, then press Enter. When a scene has both a passage and a manuscript, press Tab in the search box, or pick one from the list at the start of the bar, to switch between them. Clicking a slide in the bar shows it in the Preview and highlights its item. The slide on the Live screen keeps its Live tag until you press GO LIVE.",
      },
      {
        question: "How do I swap the passage or song a scene shows?",
        answer:
          "Right-click the item in the Preview and choose Change passage, Change manuscript, Change image or whatever it is. Pick something new and it takes the same place and size. You can do the same from the scene list at the top of the Studio, or from the three dots next to the item in the list called In this scene, which is easier on a touch screen. If the scene is live, the room sees the change after you press GO LIVE.",
      },
      {
        question: "Where are my scenes?",
        answer:
          "At the top of the Studio, next to the production name. The button shows which scene is in the Preview, such as 2/5 Welcome, with a red LIVE tag when the room sees it too. Press it to see every scene in this production: click one to prepare it in the Preview, drag one to change the order, or use its three dots or right-click it to rename, duplicate, change its layout or delete it. The plus button next to it adds a scene.",
      },
      {
        question:
          "Can I see the slides of a manuscript or passage without opening the editor?",
        answer:
          "Yes. Right-click it in the Preview, or press the three dots next to it in the list called In this scene, and choose Show slides. You can also select it and press Show slides, next to Open PiP. The sidebar lists its slides with the same Ctrl shortcuts as the editor, such as Ctrl and 3 for verse 3, or Ctrl+C for the first chorus slide. Click a slide to show it. When the Live screen shows the same manuscript or passage, it moves there too, otherwise only the Preview changes. The left and right arrow keys step through the slides too, even with nothing selected in the scene. Keys only change the Preview, so press GO LIVE to show the new slide. To stop keys from changing slides, turn off Slide keys in Studio settings. The slides stay listed while you click items on the Preview. Press the arrow at the top of the sidebar to hide them.",
      },
      {
        question:
          "How do I change the words or the look of a text item, passage or manuscript?",
        answer:
          "Right-click it in the Preview, or press the three dots next to it in the list called In this scene, and choose Edit text. Its frame on the Preview becomes a place to type, with the caret after the last word. Select some words and a toolbar floats above them: bold, italic, underline, strikethrough, highlight, lists, font, size, colour, uppercase, capitalize each word, text shadow, letter spacing and line height. Ctrl+B, Ctrl+I and Ctrl+U work while you type. Ctrl+Z and Ctrl+Y, or the Undo and Redo buttons at the top, step back and forward through your typing while the frame is open. Press Esc or click outside the frame when you are done, and Ctrl+Z afterwards takes the whole edit back, word fixes in your library included. If the item is on the Live screen, the room keeps seeing the old words until you press GO LIVE. For a passage or manuscript, a fixed word also changes in the one in your library, while the formatting stays in this production only. To keep word fixes in the production as well, turn off Send word fixes to the passage or manuscript in your library, in Studio settings. Right-click an empty part of the Preview to edit the text of any item in the scene.",
      },
      {
        question: "Can I add a passage or manuscript without the mouse?",
        answer:
          "Yes. In Add to this scene, choose Bible passage, Manuscript, Image, Video or Background, then type to search. The first result has a blue ring. Press the up and down arrow keys to move the ring, and Enter to add the ringed one. Changing what an item shows works the same way.",
      },
      {
        question:
          "How do I change a manuscript or passage for one service only?",
        answer:
          "In the list called In this scene, press the three dots next to the item and choose Open editor. The manuscript, Bible, image or video editor opens on this production's own copy, so the one in your library stays the same. With Auto update on, which it is by default, every change reaches the scene by itself. Turn it off to collect your changes and press Update scene when you are ready. Preview shows the edited version on your screen first. If the item is on the Live screen, an update shows there straight away. To go back to the library version, select the item and press Use the library version.",
      },
      {
        question: "What is the PiP window?",
        answer:
          "A small floating window for one manuscript, passage or video in a scene. It shows the current slide and its presenter notes, and lets you step through it from any page, even while its editor is open. Each item gets its own window, so a hymn, a sermon and a Bible passage can all be open at once. Click a window, then use the arrow keys, Home and End, hold Ctrl and type a slide number, or press Space to pause and resume auto-play. Esc closes that window. Choose Open PiP from the item's menu, and it opens by itself when you open the editor for an item that is in the Preview or on the Live screen.",
      },
      {
        question: "What does Lock in place do?",
        answer:
          "It pins an item where it is. It can't be dragged, resized or nudged with the arrow keys, and clicks on the preview pass through it to whatever is underneath, which helps when a camera or background fills the screen and you want to click the words on top. You can still select it from the list called In this scene to change it, hide it or delete it. Backgrounds start locked. Choose Unlock from the same menu to move it again.",
      },
      {
        question: "Can I record the service?",
        answer:
          "Yes. Press Record at the top of the Studio. Your browser asks what to record: pick the projector screen window (open it first with Present, then Go live) or the screen it is on. A timer shows how long you have recorded. Pause stops the recording and the timer, Resume carries on, and Stop saves the video straight to this computer's downloads. Sound from cameras on other devices is included. Every recording is a landscape 1080p HD video that fits TVs and monitors, kept small at about 16 MB a minute at most.",
      },
      {
        question: "Do auto-play and loop work in the Studio?",
        answer:
          "Yes. A manuscript or passage that has auto-play turned on moves to its next slide by itself while it is on the Live screen, using the seconds per slide and the loop setting from its editor. Change them for one production with Open editor, and pause or resume them from the PiP window.",
      },
      {
        question: "Which cameras can I use?",
        answer: `Any webcam, laptop camera or HDMI capture card the computer can see, or a phone, tablet or laptop on the same WiFi. To add another device, press the camera icon at the top of the Studio, or open the Share camera page on that device and press Start sharing. Then in the Studio choose Another device in the camera window and pick it from the list. Faster still, scan the QR code that window shows with the phone's camera: it is made for this Studio, so the phone opens Share camera and connects by itself. With no internet, choose Pair with a code on both devices and scan each other's code. Each camera opens once and every scene shares it, so switching scenes never restarts it. ${APP_NAME} needs an https address to open cameras.`,
      },
      {
        question: "How do I get a sharp picture from a phone camera?",
        answer:
          "Hold the phone sideways so the picture fills a wide screen. The wide box on the Share camera page shows exactly what the big screen shows. In full screen, the camera covers the whole big screen, edge to edge. Held sideways, the room sees everything on the phone's screen, and sometimes a little more above and below it, because phone screens are longer than projector screens. Held upright, the picture is taller than the big screen, so the room sees only the middle of it. In a narrower box, such as half the screen, the wide box's view shows whole with a soft blurred copy of the picture around it. Zoom the camera item in the Studio to fill that box. Turn the phone and the page turns with it: the picture fills the phone's screen with the controls on top, and the big screen gets the same picture the right way up. If the page does not turn, the phone's rotation lock is on. Turn it off, or press Full screen, which turns the page sideways on phones that allow it. Phones send a full HD picture and keep it sharp instead of blurring it when they get busy, and older phones send 720p HD so they keep up. A strong WiFi signal near the phone keeps the picture smooth too.",
      },
      {
        question: "Can I zoom a phone camera in and out?",
        answer:
          "Yes, on the phone itself. The Share camera page has zoom buttons like a phone's camera app (0.5, 1, 2 and so on, depending on the phone), a slider for anything in between, and you can pinch the picture with two fingers. The buttons over the picture hide after a few seconds so they never block the view: tap the picture, or point at it with a mouse, to bring them back. The zoom happens on the phone before the picture is sent, so the Studio, the projector, the recording and the live stream all show exactly what the camera operator sees. Where the phone lets the browser control its camera's zoom, the camera zooms itself. Otherwise the picture is cropped and enlarged, which looks softer the further you go in.",
      },
      {
        question: "Can I make a camera look brighter or more colourful?",
        answer:
          "Yes. Select the camera in the Studio and use the Brightness, Contrast and Colour sliders under Picture. The Preview changes as you drag. If the camera is already on the Live screen, press GO LIVE to send the change to the room. Reset picture puts the natural look back.",
      },
      {
        question: "Why can't I hear a phone camera?",
        answer:
          "On the phone, press Include audio on the Share camera page so it shares its microphone. In the Studio, select the camera and check that Play its sound while it is live is on under Sound. The sound then plays from the computer running the Studio whenever that camera is on the Live screen. If your sound desk already carries that microphone, turn it off to avoid an echo.",
      },
      {
        question: "Can I put text or pictures over a live camera?",
        answer:
          "Yes. Add the camera to a scene, then add text, a lower third, a scrolling announcement, a picture, a video, a manuscript or a passage on top of it. Place each one where you like, and hide or show it from Live controls without stopping the camera.",
      },
      {
        question: "Can I reuse a scene in another service?",
        answer:
          "Yes. Open the scene's menu and choose Save as a reusable layout. It then appears under Your saved layouts whenever you add a scene. You can also keep several productions, one per service or event, from the production menu at the top left.",
      },
      {
        question: "How do I add a heading or a subtitle?",
        answer:
          "Add Text, then pick its type: Normal, Heading or Subtitle. A heading sits big and bold across the top, and a subtitle sits along the bottom on a dark band. You can still move, resize and restyle it afterwards.",
      },
      {
        question: "Does it stream to YouTube or Facebook?",
        answer:
          "Yes. In the Studio, press Stream, add YouTube, Facebook, Instagram, TikTok, X, Twitch, LinkedIn, Kick or any RTMP service with its stream key, then press Go live. Open the projector screen first and choose it when the browser asks what to share. The service goes out to every platform you switched on at the same time, and you can add or remove a platform while live without stopping the others. Streaming needs a computer running Chrome or Edge.",
      },
      {
        question: "Will the live stream work on weak internet?",
        answer:
          "Yes. The stream adapts by itself: when the connection weakens, the picture is lowered for a moment instead of freezing, and the sound keeps its quality. Choose HD 720p or Data saver 480p under Picture quality if your internet is slow or costly. The Stream button shows how strong the connection is while you are live.",
      },
      {
        question: "Is my stream key safe?",
        answer:
          "Stream keys are saved only on the device you typed them on. They are sent over an encrypted connection to the streaming server only while you are live, and they are never shown back or written to logs. Anyone with your key can stream to your channel, so reset it on the platform if it is ever shared.",
      },
    ],
  },
  {
    title: "Sharing",
    faqs: [
      {
        question: "How do I send songs and slides to another device?",
        answer:
          "Open Share from the menu on both devices, connected to the same WiFi. Pick the device you want to send to, then tick the songs, passages, studio productions, pictures, videos, sounds or themes you want. Anything an item needs, like its background or sound, goes with it. The other device is asked to accept before anything arrives, and everything already on it is kept. With no internet, choose Pair with a code on the sending device and Receive with a code on the other one, then scan each other's code.",
      },
      {
        question: "Can I share a whole studio production?",
        answer:
          "Yes. Open Share and choose the Productions tab. Sending a production also sends the manuscripts, passages, pictures and videos its scenes use, and its production-only changes travel with it. Cameras are not sent, so connect them again on the other device.",
      },
    ],
  },
  {
    title: "Your data",
    faqs: [
      {
        question: "Where is my work stored?",
        answer: `Everything is saved on your own device first, inside your browser, so ${APP_NAME} keeps working without the internet. If you sign in, your library also syncs to your account and to every other device you are signed in on. Without an account nothing leaves your device, so clearing your browser's data for this site removes your library. Make a backup from time to time, or keep copies of important items with Save for offline.`,
      },
      {
        question: "How does Save for offline work?",
        answer: `Right-click a manuscript, passage, picture, video, sound, theme, production or Studio scene and choose Save for offline. ${APP_NAME} keeps a full copy of it, with every picture, video and sound it uses, inside this browser's database (IndexedDB) on this device. Nothing is downloaded to your files. Anything that so far only lives in your account is fetched from the cloud first, so it works even after it has synced. The copy stays as it was when you saved it, even if the item later changes or is deleted. Find your copies in Settings under Saved for offline, where you can restore one into your library or remove it. Saving the same item again updates its copy.`,
      },
      {
        question: "How much storage do I have?",
        answer: `Your browser decides how much space this site may use, usually a share of the free space on your device. ${APP_NAME} keeps a small part of it for itself and lets your library use up to 90% of the rest. That is your storage allocation. Settings shows how much of it is used. Your manuscripts, passages, pictures, videos, sounds, themes, backgrounds and offline copies all count towards it.`,
      },
      {
        question: "What are the storage limits for Save for offline?",
        answer:
          "Offline copies take real space, so once your storage is over 70% full a warning appears and Save for offline turns off. A save that would take storage past 70% is refused too. At 90% the warning turns red, and when storage is full, editing, uploading and auto-save pause until you free up space. Deleting things you no longer need, or removing offline copies in Settings, brings storage back under 70% and turns Save for offline on again. Reset App to Defaults keeps your offline copies.",
      },
      {
        question: "How do I back up my work or move it to a new device?",
        answer:
          "Open Settings and press Export Data. This saves your whole library, including pictures, videos, sounds and studio productions, into one .zip file. On the other device, press Import Data and choose that file. You can replace everything there, or merge the two and choose which copy wins when both have the same item. If both devices are on the same WiFi, Share does the same thing with no file to carry.",
      },
      {
        question: "What happens when I reset the app?",
        answer: `Reset App to Defaults, in Settings, deletes all your manuscripts, studio productions, your own themes, backgrounds, sounds and settings, and puts the app back to how it was the first time you opened it. It cannot be undone, so you have to type ResetApp to confirm. To keep something safe, open its menu and choose Keep on reset first. Manuscripts, saved passages, images, videos, themes and studio productions can all be kept. The Free plan, and using the app signed out, keeps ${KEEP_ON_RESET_LIMITS.free} items in total, Church keeps ${KEEP_ON_RESET_LIMITS.church}, Church Pro ${KEEP_ON_RESET_LIMITS.churchPro} and Ministry ${KEEP_ON_RESET_LIMITS.ministry}. A kept production keeps its scenes, passages and manuscripts, but the pictures and videos it shows survive only if you keep them too.`,
      },
    ],
  },
];
