# MarrowKit against UI SDK

What UI SDK is, what of it `prim` and the kit have, what is different on purpose, and what `ui` cannot do yet. The
components that came beside it are in `docs/UI-SDK-NEW.md`; how ours are written is in `docs/KIT.md` and `prim/README.md`.

Read from: `@ui-sdk/core` and `@ui-sdk/react` 0.1.0-beta.26 (Apache-2.0; its docs and its compiled state
machines, which win where the docs are silent), and ours by its source and tests. Behaviour is restated here in our
words. **Nothing of UI SDK's code or text goes into the repository**; if a table of its constants is ever
copied closely, Apache-2.0 asks for its notice in `THIRD_PARTY_NOTICES.md`.

## 1. The sense of it

**What a person feels.** Every control answers the keyboard the way the same control does everywhere: Tab goes
from one *thing* to the next (a radio group, a toolbar, a menu are one thing each), arrows move inside it,
Home and End reach its ends, letters find a row, Enter and Space act, Escape backs out one level and the keyboard
returns to where it was. A pointer and a keyboard can be mixed mid-gesture without either losing its place. What
opens over the page knows what opened it, closes for the reason one expects, and says what it is to a screen
reader. Nothing surprises twice: the same rule holds in the menu, the select, the combobox and the tree.

**What an author gets.** Parts with no look, and state apart from both. A component is uncontrolled until given
a value; every change is *asked* first, with a reason (`outside-press`, `escape-key`, `list-navigation`) and
may be refused. Behaviours (roving focus, typeahead, selection, popup, drag) are small, know nothing of each
other, and meet only in a component's own code. A test harness sends keys as a person would and reads state,
focus and what was announced; a pattern checker holds any component of a kind (menu, tabs, listbox) to that
kind's rules.

**How it composes.** `behaviour → primitive (state + parts) → renderer → your look`. One popup machine under
menu, select, popover, dialog and tooltip, differing by a preset; one list engine under select, listbox,
combobox and command; one change path under everything.

**Ours.** The same. A component is composed of its parts (`accordion`, `accordion_item`, `accordion_trigger`,
`accordion_content`), each of which holds whatever the app draws and finds its component by where it stands. It keeps
its own value until the app gives one; every change is asked first with its reason and can be refused. Under them is
one floor, `prim.Root`: what a browser gives a page and UI SDK takes for granted.

| | UI SDK | Ours |
| --- | --- | --- |
| Parts | elements in markup, state in a store | functions with a block called in `draw`; the root keeps the values |
| A value | uncontrolled, `defaultValue`; or `value` and `onValueChange` | `start:`; or `value:` and `r.changed<T>(key)` in `update` |
| Refusing a change | `event.cancel()` | `r.refuse()`, or a controlled value left as it was |
| Reaching in from outside | a controller, a ref | the component's key: `r.value<T>(key)`, `r.set(key, v)`, `r.forget(key)`, `r.open(key)` |
| When a value is forgotten | the element unmounts | a frame draws neither it nor what keeps its place: a shut panel, an unshown tab, a row out of sight keep theirs |
| What opens over the page | one tree, moved by a portal | two halves that share a key, since `ui` has no portal: `select_trigger` in the page, `select_content` after it |
| Kinds | pattern checks on mounted markup | `testing`'s walk over every component, and one table of scenarios |

## 2. Which side wins

One rule, and its exceptions are all here. A new exception is added to this table or it is a bug.

> **Inside a component UI SDK decides. The Mac decides what is the system's and not the component's: the
> names of keys and gestures, how text is edited, and what every AppKit app does with the pointer's focus and
> with a modal window.**

| # | Where | UI SDK | Ours | Why |
| --- | --- | --- | --- | --- |
| 1 | `mod` | Cmd on Apple, Ctrl elsewhere | Cmd; Ctrl+N and Ctrl+P stay next and previous in lists under a field, as UI SDK does on Apple | names of keys |
| 2 | A press on a button | the button takes the keyboard | the keyboard goes back to where typing was (`Scope.home`), unringed | AppKit and Safari: a click does not focus a button |
| 3 | Closing a layer the pointer opened | keyboard to its trigger | to the home below it | follows from 2: the trigger never had it |
| 4 | Disabled rows of a menu | reached by arrows and typeahead | skipped; still read by a screen reader | `NSMenu` |
| 5 | Modal dialog, press outside | closes it | does nothing (a flag turns it on); a popover closes | a Mac's modal window is not dismissed by a stray click |
| 6 | Cancel | Escape | Escape, and Cmd+. on a modal layer | the system's cancel |
| 7 | Context menu from the keyboard | Shift+F10, Menu key | none by default | no such key on a Mac; VoiceOver has its own |
| 8 | Reaching toasts | F6 | no default chord (F6 is a media key); they are last in the Tab order, and an app may bind one | names of keys |
| 9 | Text in a field | the browser's keys | `ui`'s field: Home and End, Option and Cmd arrows, Ctrl+A/E/K | how text is edited |
| 10 | Scroller | shows on hover, hides 600 ms after | one bar of ours, the same on every system: thin, no track; shows while its view scrolls or the pointer is over that view (the innermost a wheel would move) and no other, goes 400 ms after the pointer left; thumb at least 28 pt, taken by a strip wider than it is drawn; shown always where the system says so | comfortable with a mouse and a trackpad alike; one view's bar never answers for another's |
| 11 | Motion | none of its own | a menu, a select, a popover are there at once and go at once; a dialog, the palette and a tooltip fade in; toasts move as Sonner's | the kit's look, not behaviour: a list that fades over its own control shows two texts at once |
| 12 | Extra keys ours has and UI SDK lacks | radio: no Home, End | kept | they contradict nothing |
| 13 | The ends of a menu | the arrows go round | they stop; Home, End, Page Up, Page Down, and Cmd or Option with an arrow go to an end | `NSMenu` |
| 14 | Escape in a menu inside a menu | closes that one | closes them all; Left closes that one | `NSMenu` |
| 15 | A row that turns on or off | the menu stays | it closes, as at any row; taken by Space it stays, to turn another | `NSMenu` closes; Space is the one key in it no Mac habit is tied to |
| 16 | The ends of a list; a row disabled in it | the arrows go round; reached | they stop there; passed | `NSTableView` |

Rows 13 to 15 were settled at step 4 by asking `NSMenu` itself (a menu tracked by a small program that posts its own
keys, macOS 26): the arrows, Page keys, Cmd and Option arrows, Escape, letters, Space, Tab, rows that are off, one
that holds a menu.

Not exceptions, though a Mac differs. Tab closes a menu and goes on (`NSMenu` lights its last row, which nobody
is taught and which would leave no way out by Tab). A letter typed again after a rest goes to the next row that starts
so (`NSMenu` goes to the first again), and letters no row starts with light nothing (`NSMenu` lights the nearest by the
alphabet, which means nothing in a menu that is in no order). Tab stops at every control (a Mac by default
only at fields). In each UI SDK's way does what the Mac's does and more.

## 3. The table

Every component and utility of UI SDK. `[=]` same (checked in our source or its test), `[≠]` different and
ours is to follow, `[ours]` different and ours stays (the number is §2's), `[∅]` missing, `[no]` not to be copied (§5). "ui" marks what Blood's `ui` cannot do
yet (§6).

### 3.1 Utilities

| UI SDK | Ours | Behaviour by behaviour |
| --- | --- | --- |
| Modality, focus ring | `prim.Focus`, `Root.ring_at` | [=] ring only where the keyboard brought focus, never round text, none in a window behind · [=] focus moved by code is ringed only if a key caused it · [ours 2] a press leaves no focus on a button · [=] a key pressed after a pointer's focus rings it |
| Roving focus | `prim.group`, `select_on_arrows`, `roving_index` | [=] **one Tab stop a composite** · [=] entering lands on the remembered or the chosen item · [=] arrows by axis, Home, End, round · [=] `loop` off stays at the end (`prim.group`'s `loops`) · [=] Left and Right swap right to left · [=] a disabled item that still takes the keyboard (`State.dimmed`) · [=] a field in a group keeps its caret keys until its end (`prim.arrows_leave_field`) · [=] arrows with Option, Ctrl, Cmd left alone |
| Typeahead | `prim.Menu` | [=] buffer of 500 ms · [=] one letter looks after the lit row, more from it · [=] the same letter again steps on · [=] Space joins a running buffer · [=] at a label's start, disabled skipped · [=] accents folded (`prim.fold`) |
| Layers: Escape | `prim.Layer`, `dismiss`, `root`, `over` | [=] innermost only, a press a level · [=] a modal one keeps it from what is under · [=] something inside takes Escape first by rule: a field that Escape empties, a tooltip, a drag · [∅] not while composing text (ui: it does not say that it is) |
| Layers: outside press | `prim.Popup`, `Layer.out` | [=] menus, popovers: on press **down** · [=] non-modal popover: the press also reaches what it hit · [=] a menu swallows it · [=] a dialog counts the whole click, so a selection dragged out does not close it · [=] one press closes every non-modal level |
| Layers: reasons | `prim.Why` | [=] every close says why (Escape, outside, focus left, window behind, item taken, trigger) · [=] a layer that may not be dismissed, and its refused attempt told (`r.refuse()`, `r.refused(key)`) |
| Layers: focus | `Focus.sync`, `Opened` | [=] opened by key: home ringed; by pointer: unringed · [=] closed: back to the opener when a key opened it, or it is text one was typing in, and it is still there · [ours 3] pointer-opened: to the home below · [=] modal: Tab **goes round inside** · [=] non-modal: Tab leaving closes it (`FocusOut`) · [=] window behind closes menus · [=] where focus first lands: an autofocus mark (`prim.autofocus`), else the first control, a group's being its one stop; with neither nothing in it (theirs: the panel) · [=] opener gone: what had the keyboard before · [=] closing a parent closes its children |
| Hover intent | `Root.tip`, `TIP_MS`, `TIP_WARM_MS`, `Layer.rest` | [=] tooltip after 600 ms · [=] warm window 400 ms after one closed · [=] the next in the window at once · [=] keyboard focus shows it at once · [=] a press hides it until the pointer leaves and returns · [=] Escape hides it and closes nothing else · [=] the window going behind hides it, and coming back does not bring it · [=] a submenu after 100 ms · [=] a popover after 300 ms, gone at once (`Manner.Peek`) · [=] a hover card · [≠] a key pressed on its control hides it (ui: a press does it here; a frame does not say which key a control took) · [=] the bridge: trigger and panel each 4 pt larger, the pointer may cross between · [=] the safe triangle for submenus |
| Placement | `prim.place_at`, `place` | [=] four sides, three alignments · [=] flips only to the opposite side · [=] only when that side has more room · [=] shifts inside 8 pt of the edges · [=] never shifted off its anchor · [=] lies over its anchor when neither side fits · [=] a menu's height capped to its room, scrolling inside · [=] sides named by reading direction (`place_at`'s `rtl`) · [=] an arrow |
| Presence, reduced motion | `kit/motion`, `FrameIn.still` | [ours 11] · [=] under Reduce Motion nothing moves |
| Announce | `Root.announce`, `FrameOut.announcements` | [=] a polite and an assertive channel, what comes in one frame said as one · [=] "N results" 500 ms after typing rests · [=] "Loading" after a second pending · [=] a toast is said as it comes to show; a field's error is a live region |
| Selection of several | `prim.Listing` | [=] one, turned beside the rest (Command, or Space in a list of checks), extended from an anchor, all and none again · [=] a range begun anew lets the last one go, with Command keeps it |
| Shortcuts | `hotkeys.on`, `hotkeys.bind`, `hotkeys.label` | [=] a modal layer holds the window's keys · [=] a chord shown on a menu row and read with it · [=] a row's chord runs it while its menu is closed · [=] typing in a field stays typing |
| Virtual lists | `prim.visible_rows`, `Column`, `virtual_list` | [=] only rows in view built, a few past each edge · [=] rows of any height · [=] Home, End, typeahead over rows not built (`listbox`: the row the keyboard is on is always built) · [=] place and count told for each row · [=] a key's highlight scrolls into sight, a pointer's does not |
| Drag | `prim.Dock`, `on_drag` | [=] a threshold (ours 4 pt, theirs 3) · [=] Escape calls it off, value back · [=] ends when the window goes behind · [=] hold to repeat: 400 ms, then every 60 |
| Number steps | `prim.Steps`, `prim.step_key` | [=] step, large step (×10), Home and End, snapping to a grid counted from the least |
| Change, controlled state | `RootMsg.Change`, `Root.changed` | [=] kept by the component from a starting value, or by the app · [=] asked first, and refused · [=] with its reason (`r.why()`) · [=] read and set from outside, typed |
| Direction | `v.rtl()` | [=] groups, trees, menus, dividers, sliders, calendars and placed panels turn |
| Text match, fuzzy | `prim.fold`, `prim.Finder` | [=] accents and case folded, a word's start before its middle |
| What a search found, marked | `matched_text`, `Row.found` on `prim.found_in` | [ours] every place, by the search's own rule, the words not moving; the "…" when it is in the part cut away; none in a script whose letters join |
| Dates | `prim.DateWords`, `prim.Calendar` | [=] a day typed as people write it, months and days in the app's words |
| Forms, server render, top layer, agent bridge, find-in-page, sheets, Android Back | | [no] |

### 3.2 Components

| UI SDK | Ours | Behaviour by behaviour |
| --- | --- | --- |
| Button | `button` | [=] a press is down and up on it; let go away, nothing · [=] Space and Enter press it · [=] Enter once on key down with no repeat · [≠] Space on key up (ui) · [ours 2] · [=] disabled yet a Tab stop (`state: State { dimmed: true }`) · [=] pending: busy, refuses a second press, "Loading" after 1 s · [=] disabled: no stop, no press, read as dimmed |
| Toggle, toggle group | `toggle`, `toggle_group` | [=] read as on or off · [=] a group is one stop; arrows move and never press · [=] may be unpressed or not (`firm:`) |
| Checkbox | `checkbox` | [=] Space toggles · [=] **Enter never toggles**: it is the window's (a dialog's default) · [=] mixed, and a press on it checks · [=] read as checked, unchecked, mixed · [=] read-only |
| Switch | `switch` | [=] Space · [=] Enter, as the checkbox · [=] no drag on the thumb · [=] read-only |
| Radio group | `radio_group` | [=] arrows on both axes move and pick, round · [=] disabled skipped · [=] one stop: the picked one, else the first · [=] Enter never picks · [ours 12] Home, End · [=] right to left · [=] the keyboard follows the pick |
| Segmented control | `segmented` | [=] it is a radio group: arrows pick, one stop, Space picks · [=] a segment disabled |
| Input | `text_field`, `search_field` | [=] typing, caret, composing · [=] a Clear button, keyboard stays · [=] a name apart from its placeholder · [=] Escape empties a filled field that has Clear · [=] read-only |
| Field, label | `labelled` | [=] label, hint, error (live) · [=] an invalid look · [=] a press on the label focuses the control |
| Select | `select_trigger`, `select_content` | [=] Enter, Space open · [=] Down, Up open (on the chosen); Home, End open on first, last · [=] letters on a closed one pick without opening · [=] opens on the chosen row · [ours 13] Down, Up, skipping disabled; Home, End · [=] Page Up, Page Down are first, last · [=] Enter, Space take; Escape closes, keyboard to it · [=] Tab closes it · [=] press, drag, release: 200 ms or 4 pt · [=] the pointer lights the row under it; a still pointer does not · [=] several at once (`many:`) |
| Menu | `menu_trigger`, `menu_content` on `prim.Menu` | [=] opened by the pointer: nothing lit, as the press goes down · [=] by a key: the first · [=] Up on its button opens on the last · [ours 13] Down, Up, Home, End, Page keys · [=] Enter, Space · [=] typeahead (above) · [=] Tab closes · [ours 4] · [=] taking a row closes and the keyboard returns · [=] chord hints · [=] submenus: Right and Left, after 100 ms under the pointer, the safe triangle · [ours 14] Escape · [ours 15] checkbox and radio rows · [=] a press held and let go on a row · [∅] rows read as menu items (ui) |
| Context menu | `context_menu_trigger`, `context_menu_content` on `prim.Menu` | [=] a secondary press, Control-click, Shift-F10, and Control-Return as the Mac has it · [=] at the pointer with nothing lit, by a key under the thing with the first lit · [=] all of the menu's · [=] the press may be held and let go on a row; let go where it went down it stays · [=] a secondary press elsewhere goes to what is there |
| Listbox | `listbox`, `prim.Listing` | [=] one stop, at the row left or the one chosen · [=] arrows, Home, End, Page = 10 rows, typeahead · [=] what the arrows come to is chosen, or, in a list of checks, not · [=] several: Shift+arrows, Shift+Space, a press with Shift or Command, Cmd+A · [ours 16] · [=] a row taken by Enter or a double click where rows open · [≠] read as an option (ui) |
| Combobox, command | `combobox_input`, `combobox_chips`, `combobox_content`, `command`, `command_content` on `prim.Finder` | [=] the keyboard stays in the field, arrows light rows and go round, Page = 10 rows, Home and End are the caret's · [=] the pointer lights rows, a still one does not · [=] Escape puts the chosen one back · [=] "2 results" once typing rests, the row lit as a key moves to it, "removed" for a chip · [=] autocomplete, whose value is its text (`autocomplete_input`) |
| Trigger menu (a list at the caret for @ and /) | `trigger_menu_content` | [=] opens at its sign after a space, and is read from what follows it · [=] at the caret, the keyboard staying in the field · [=] what is taken stands after the sign, or only runs (`clears:`) · [=] Escape leaves the text and does not open again for that word |
| Tabs | `tabs`; `tab_strip` (document tabs) | [=] one stop: the chosen tab; arrows move and choose; Home, End; Delete closes · [=] read "title, tab, 2 of 5", chosen · [=] tabs with panels, automatic or by Enter; Tab goes from the tab into its panel · [ours] dragging, splitting, closing (UI SDK has none) |
| Toolbar | `toolbar`, `rule_up` | [=] one stop, arrows never press, round · [=] a field in it keeps its keys but at its text's ends |
| Tree | `tree`, `prim.Listing` | [=] one stop; Up and Down through the rows that show, ends not passed · [=] Right opens, then goes in; Left shuts, then goes out · [=] with Option all under it · [=] * opens every row beside · [=] typeahead, Home, End · [=] level, open or shut, and place read, in words (ui) · [no] lines dragged about in it, until an app asks |
| Popover | `popover_trigger`, `popover_content` | [=] Escape, outside press · [=] a trigger that toggles and says expanded · [=] Tab flows in and out; leaving closes · [=] opening on hover, which takes no keyboard; a press then keeps it |
| Dialog | `dialog_trigger`, `dialog_content` | [=] Escape closes, keyboard back to its opener · [=] read as a dialog by its title · [=] one over another, Escape the top · [=] Tab round inside · [=] first focus by rule · [ours 5] · [ours 6] · [=] not modal (`dialog_beside`) · [=] a close that waits on work (`Popup.busy`) |
| Alert dialog | `confirm` | [=] never closed by a press outside · [=] the safe button first · [=] Escape answers no · [≠] read as an alert (ui) |
| Drawer | none | left out: on a Mac a sheet that must be answered is a `dialog`, and what stands at an edge is the `sidebar` |
| Tooltip | `tooltip`, `tip_layer` | timing above · [=] never takes the keyboard · [=] one at a time · [ours] not read by itself: the control's own name says it; **every control of the kit takes a name of its own, so none is named by its tooltip alone** |
| Hover card | `hover_card_trigger`, `hover_card_content` | [=] after a rest of the pointer, gone after a shorter one · [=] the pointer may go into it · [=] it takes no keyboard |
| Toast | `toasts`, `Root.toast` | [=] 5 s · [=] a close button · [=] polite, and [=] an error breaks in · [=] pauses under the pointer, with the keyboard in it, with the window behind · [Sonner] any number, three deep behind the newest, spread out under the pointer or the keyboard · [Sonner] one comes up from the edge, one that goes is drawn going, a drag to the side past 45 pt dismisses · [=] Escape on a focused one dismisses it, and the keyboard goes to the next, or back where it was · [ours 8] · [Sonner] an action · [Sonner] one that loads stays, and becomes its result |
| Accordion, collapsible | `accordion`, `collapsible` | [=] Enter and Space, no arrows · [=] what closes under the keyboard gives it to its line · [ours] opens by its height, turned round where it is |
| Slider | `slider`, and `audio_bar`'s scrubber, on `prim.Slider` | [=] arrows, Page keys, Home, End · [=] a press beside the thumb brings it · [=] Escape in a drag puts it back · [∅] read as a slider (ui) |
| Calendar, date picker | `calendar`, `date_picker` | [=] the keys of a grid of days · [=] the month said as it turns |
| Number input | `number_field`, `prim.Number` | [=] Up, Down, Shift and Page for ×10, Option for ÷10, Home, End · [=] a button held goes on, and rests while the pointer is off it · [=] one Tab stop · [=] what is typed is read on Enter or as the keyboard leaves, into the range · [no] the wheel, which theirs has off · [no] scrubbing its label, and grouped thousands, until an app asks · [∅] Shift with a press on a button (ui: a drag says no modifiers) |
| Progress | `progress` | [=] value and name read · [=] indeterminate |
| Meter | `meter` | [=] its name, and its value in the app's words · [≠] read as a group (ui has no such role) |
| Separator | `rule`, `rule_up`, `menu_separator` | [=] |
| Scroll area | `scroll_area`, `prim.scroller` | [=] wheel and keys as the system's · [=] thumb drag · [=] stick to the end (`pin_end`) · [ours 10] · [=] a press on the track pages toward it, again while it is held (with the pointer on the bar) · [=] Escape while dragging the thumb puts it back |
| Resizable | `divider`, `prim.Divider`; `prim.seams` in a dock | [=] arrows step, Shift a larger step · [=] double click evens · [=] named and valued for a screen reader · [=] Home, End to least and most · [=] Enter collapses and restores · [=] collapse past halfway when dragged · [=] Escape puts a drag back · [ours] `pane` gives a little past its limits, and springs · a dock's own keep to the first three: its panes fold by closing |
| Avatar, card, breadcrumb, textarea | `avatar`, `card`, `breadcrumb`, `textarea` | [=] a textarea takes Tab as the way out and grows with its lines |
| Date input, time input (segments) | `date_input`, `time_input` | [=] a segment a stop of the arrows, one Tab stop for all · [=] Up and Down turn it, round · [=] digits fill it and go on · [=] Backspace empties it · [=] in the order the app's words have · [=] what cannot be shows as wrong |
| OTP, token input, password, file input, rating, stepper, pagination | none | [no] until an app asks (§5) |
| Menubar, navigation menu | none | [no] |
| Carousel, timeline, waterfall, colour picker, image cropper, preferences | none | [no] |

Ours and not UI SDK's: the dock (tabs and splits), text selection across blocks and across the texts that read on
from one to the next (which the parity table therefore does not hold, but the kit's own tests), the editor, Markdown, the
image viewer, the question card. They keep their behaviour.

**Counts** (marks in the two tables above): 227 same, 5 different and to follow, 23 different and ours stays, 4 missing, 7 not to be copied. What is different or missing waits for `ui` (§6). The parity table has 145 scenarios, all held.

## 4. How it is held

`proof/parity/parity.blood` has the patterns and the runner, `proof/parity/scenarios.blood` the table of what a person does and what must
come of it, `examples/tasks/specimens_tests.blood` one specimen a component, wired as an app would, between two buttons. What
is open, lit, chosen and valued is read from what a screen reader is given, so a scenario fails when a role or a state is wrong
though the picture is right. `check.sh` fails while a component that takes a message is not on that bench, or in its list of
those that need not be, with why.

## 5. Not worth copying

| What | Why not |
| --- | --- |
| Forms: `name`, hidden inputs, native validation, reset, restore, implicit submit | an app's `update` holds the values; there is no document to submit. What remains is Enter going to a dialog's default |
| Controllers | a component is reached by its key |
| Server rendering, hydration, typed-before-hydration | a window |
| Top layer, portals, `container`, inert, scroll lock | `ui` draws overlays itself; a scrim already takes the presses |
| Sheets on small touch screens, long press, Android Back, edge swipes | no touch on a desktop. |
| Find-in-page opening panels, link-rendered items, `render` | no page, no links to follow |
| The agent bridge, WebMCP | another project |
| Menubar | a Mac app has the system's |
| Navigation menu, pagination, carousel | a web site's furniture |
| Timeline, waterfall, colour picker, image cropper, rating, stepper | large, special, no user here |
| OTP, password, file input, token input | no user here; a Mac has its own Open panel and password field |
| `preferences` | `native.Kept` |
| Its fallback fonts for week starts and its own date parser | the system's locale |

## 6. What `ui` has to give

| Need | For | Until then |
| --- | --- | --- |
| Roles: menu item, option, alert dialog, slider, meter, spin button; an active row; an assertive region | a screen reader hearing what a thing is | buttons with their state and a name that says the kind ("…, tab, 2 of 5") |
| Key up | Space on release | act on key down |
| What a control did with a key, told to the frame | a key hiding the tooltip of what it presses | a press of the pointer does |
| What is held with a press or a drag | Shift with a press on a number's button | Shift with the arrows |
| Whether text is being composed | Escape that ends a composition and not the dialog | the composition's own Escape is the field's |
| A portal | a panel written inside its component | two halves that share a key |
| A corner of its own for each corner of a box | buttons joined in a group | they stand apart |

## 7. Not verified

- Nothing of UI SDK was run: its behaviour is from its docs and from reading its compiled source, parts of it only by search.
- No VoiceOver was listened to, on either side.
- That a list on the Mac (`NSTableView`) passes a row that cannot be chosen and stops at its ends is habit, not asked of it as
  `NSMenu` was.
