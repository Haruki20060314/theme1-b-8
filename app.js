const shiftForm = document.querySelector(".shift-form");
const shiftDate = document.querySelector("#shift-date");
const startTime = document.querySelector("#start-time");
const endTime = document.querySelector("#end-time");
const shiftList = document.querySelector("#shift-list");
const addButton = document.querySelector("#add-button");

const calendarBody = document.querySelector("#calendar-body");
const currentMonth = document.querySelector("#current-month");
const prevMonth = document.querySelector("#prev-month");
const nextMonth = document.querySelector("#next-month");
const selectedDate = document.querySelector("#selected-date");
const allShiftList = document.querySelector("#all-shift-list");

const messageList = document.querySelector("#message-list");
const messageInput = document.querySelector("#message-input");
const sendMessageButton = document.querySelector("#send-message");

const shiftStorageKey = "shifts"
const messageStorageKey = "shift-talk.messages"
const dateFormatter = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long" });
const messageDateFormatter = new Intl.DateTimeFormat("ja-JP", {
dateStyle: "short",
timeStyle: "short",
});

const today = new Date();
const todayKey = toDateKey(today);
let displayedMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDateKey = ""

let shifts = readRecords(shiftStorageKey).filter(isShiftRecord);
let messages = readRecords(messageStorageKey).filter(isMessageRecord);

const shiftFeedback = createElement("p", "form-feedback");
shiftFeedback.setAttribute("role", "status");
shiftForm.append(shiftFeedback);

const messageFeedback = createElement("p", "form-feedback");
messageFeedback.setAttribute("role", "status");
sendMessageButton.after(messageFeedback);

addButton.addEventListener("click", registerShift);
shiftForm.addEventListener("submit", (event) => {
event.preventDefault();
registerShift();
});

prevMonth.addEventListener("click", () => changeMonth(-1));
nextMonth.addEventListener("click", () => changeMonth(1));
calendarBody.addEventListener("click", (event) => {
const dateButton = event.target.closest("button[data-date]");
if (dateButton) {
selectDate(dateButton.dataset.date);
}
});

sendMessageButton.addEventListener("click", sendMessage);

renderCalendar();
renderShiftList();
renderSelectedShifts();
renderMessages();

function registerShift() {
const date = shiftDate.value;
const start = startTime.value;
const end = endTime.value;

if (!date || !start || !end) {
shiftFeedback.textContent = "å‹¤å‹™æ—¥ã¨é–‹å§‹ãƒ»çµ‚äº†æ™‚é–“ã‚’å…¥åŠ›ã—ã¦ãã ã•ã„ã€‚"
const missingInput = [shiftDate, startTime, endTime].find((input) => !input.value);
missingInput.focus();
return;
}

if (end <= start) {
shiftFeedback.textContent = "çµ‚äº†æ™‚é–“ã¯é–‹å§‹æ™‚é–“ã‚ˆã‚Šå¾Œã«ã—ã¦ãã ã•ã„ã€‚"
endTime.focus();
return;
}

const shift = { id: `${Date.now()}-${Math.random()}`, date, start, end };
const updatedShifts = [...readRecords(shiftStorageKey).filter(isShiftRecord), shift];
if (!writeRecords(shiftStorageKey, updatedShifts, shiftFeedback)) {
return;
}

shifts = updatedShifts;
startTime.value = ""
endTime.value = ""
shiftFeedback.textContent = "ã‚·ãƒ•ãƒˆã‚’ç™»éŒ²ã—ã¾ã—ãŸã€‚"

const [year, month] = date.split("-").map(Number);
displayedMonth.setFullYear(year, month - 1, 1);
selectedDateKey = date;
renderCalendar();
renderShiftList();
renderSelectedShifts();
}

function removeShift(id) {
const updatedShifts = readRecords(shiftStorageKey)
.filter(isShiftRecord)
.filter((shift) => shift.id !== id);
if (!writeRecords(shiftStorageKey, updatedShifts, shiftFeedback)) {
return;
}

shifts = updatedShifts;
renderCalendar();
renderShiftList();
renderSelectedShifts();
shiftFeedback.textContent = "ã‚·ãƒ•ãƒˆã‚’å‰Šé™¤ã—ã¾ã—ãŸã€‚"
}

function changeMonth(offset) {
displayedMonth.setMonth(displayedMonth.getMonth() + offset);
selectedDateKey = ""
renderCalendar();
renderSelectedShifts();
}

function selectDate(date) {
selectedDateKey = date;
shiftDate.value = date;
for (const button of calendarBody.querySelectorAll("button[data-date]")) {
button.setAttribute("aria-pressed", String(button.dataset.date === date));
}
renderSelectedShifts();
}

function renderCalendar() {
const year = displayedMonth.getFullYear();
const month = displayedMonth.getMonth();
currentMonth.textContent = `${year}å¹´${month + 1}æœˆ`;

const firstColumn = (displayedMonth.getDay() + 6) % 7;
const lastDay = new Date(displayedMonth);
lastDay.setMonth(month + 1, 0);
const dayCount = lastDay.getDate();
const cellCount = Math.ceil((firstColumn + dayCount) / 7) * 7;
const rows = document.createDocumentFragment();
let row;

for (let columnIndex = 0; columnIndex < cellCount; columnIndex += 1) {
if (columnIndex % 7 === 0) {
row = document.createElement("tr");
rows.append(row);
}

const cell = row.insertCell();
const day = columnIndex - firstColumn + 1;
if (day < 1 || day > dayCount) {
cell.className = "calendar-day-empty"
continue;
}

const date = new Date(displayedMonth);
date.setDate(day);
const dateKey = toDateKey(date);
const content = createElement("div", "calendar-day");
const button = createElement("button", "date-shift day-number", day);

button.type = "button"
button.dataset.date = dateKey;
button.setAttribute("aria-label", dateFormatter.format(date));
button.setAttribute("aria-pressed", String(dateKey === selectedDateKey));

if (dateKey === todayKey) {
content.classList.add("is-today");
button.setAttribute("aria-current", "date");
}

content.append(button);
for (const shift of shiftsOn(dateKey)) {
content.append(createElement("span", "calendar-shift", shiftTime(shift)));
}
cell.append(content);
}

calendarBody.replaceChildren(rows);
}

function renderShiftList() {
const items = document.createDocumentFragment();
const sortedShifts = [...shifts].sort((left, right) =>
left.date.localeCompare(right.date) || left.start.localeCompare(right.start)
);

for (const shift of sortedShifts) {
const item = createElement("li", "shift-item");
const removeButton = createElement("button", "remove-button", "å‰Šé™¤");
removeButton.type = "button"
removeButton.setAttribute("aria-label", `${shift.date} ${shiftTime(shift)}ã‚’å‰Šé™¤`);
removeButton.addEventListener("click", () => removeShift(shift.id));

item.append(
createElement("span", "shift-item-date", shift.date),
createElement("span", "shift-item-label", shiftTime(shift)),
removeButton
);
items.append(item);
}

if (!items.hasChildNodes()) {
items.append(createElement("li", "empty-message", "ç™»éŒ²ã—ãŸã‚·ãƒ•ãƒˆãŒã“ã“ã«ä¸¦ã³ã¾ã™ã€‚"));
}
shiftList.replaceChildren(items);
}

function renderSelectedShifts() {
allShiftList.replaceChildren();
if (!selectedDateKey) {
selectedDate.textContent = "ã‚«ãƒ¬ãƒ³ãƒ€ãƒ¼ã®æ—¥ä»˜ã‚’é¸æŠžã—ã¦ãã ã•ã„ã€‚"
return;
}

const day = Number(selectedDateKey.split("-")[2]);
const date = new Date(displayedMonth);
date.setDate(day);
selectedDate.textContent = dateFormatter.format(date);
const dateShifts = shiftsOn(selectedDateKey);
if (dateShifts.length === 0) {
allShiftList.append(createElement("p", "empty-message", "ã“ã®æ—¥ã®ã‚·ãƒ•ãƒˆã¯ã‚ã‚Šã¾ã›ã‚“ã€‚"));
return;
}

for (const shift of dateShifts) {
const row = createElement("div", "employee-row");
row.append(
createElement("span", "employee-name", "è‡ªåˆ†"),
" ",
createElement("span", "shift-bar", shiftTime(shift))
);
allShiftList.append(row);
}
}

function sendMessage() {
const text = messageInput.value.trim();
if (!text) {
messageFeedback.textContent = "ãƒ¡ãƒƒã‚»ãƒ¼ã‚¸ã‚’å…¥åŠ›ã—ã¦ãã ã•ã„ã€‚"
messageInput.focus();
return;
}

const message = { text, sentAt: new Date().toISOString() };
const updatedMessages = [...readRecords(messageStorageKey).filter(isMessageRecord), message];
if (!writeRecords(messageStorageKey, updatedMessages, messageFeedback)) {
return;
}

messages = updatedMessages;
renderMessages();
messageInput.value = ""
messageFeedback.textContent = "ãƒ¡ãƒƒã‚»ãƒ¼ã‚¸ã‚’é€ä¿¡ã—ã¾ã—ãŸã€‚"
}

function renderMessages() {
const items = document.createDocumentFragment();

for (const message of messages) {
const item = createElement("div", "message-item");
const timestamp = createElement(
"time",
"message-datetime",
messageDateFormatter.format(new Date(message.sentAt))
);
timestamp.dateTime = message.sentAt;

const messageText = createElement("div", "message-text");
const lines = message.text.split("\n");
for (const [index, line] of lines.entries()) {
if (index > 0) {
messageText.append(document.createElement("br"));
}
messageText.append(line);
}

item.append(createElement("div", "message-name", "è‡ªåˆ†"), timestamp, messageText);
items.append(item);
}

if (!items.hasChildNodes()) {
items.append(createElement("p", "empty-message", "ãƒ¡ãƒƒã‚»ãƒ¼ã‚¸ãŒã“ã“ã«è¡¨ç¤ºã•ã‚Œã¾ã™ã€‚"));
}
messageList.replaceChildren(items);
}

function shiftsOn(date) {
return shifts
.filter((shift) => shift.date === date)
.sort((left, right) => left.start.localeCompare(right.start));
}

function shiftTime(shift) {
return `${shift.start}ï½ž${shift.end}`;
}

function toDateKey(date) {
const year = String(date.getFullYear()).padStart(4, "0");
const month = String(date.getMonth() + 1).padStart(2, "0");
const day = String(date.getDate()).padStart(2, "0");
return `${year}-${month}-${day}`;
}

function isShiftRecord(record) {
return typeof record?.id === "string"
&& typeof record.date === "string"
&& typeof record.start === "string"
&& typeof record.end === "string"
}

function isMessageRecord(record) {
return typeof record?.text === "string"
&& typeof record.sentAt === "string"
&& Number.isFinite(Date.parse(record.sentAt));
}

function readRecords(key) {
try {
const value = JSON.parse(localStorage.getItem(key) ?? "[]");
return Array.isArray(value) ? value : [];
} catch {
return [];
}
}

function writeRecords(key, records, feedback) {
try {
localStorage.setItem(key, JSON.stringify(records));
return true;
} catch {
feedback.textContent = "ä¿å­˜ã§ãã¾ã›ã‚“ã§ã—ãŸã€‚ãƒ–ãƒ©ã‚¦ã‚¶ãƒ¼ã®ä¿å­˜è¨­å®šã‚’ç¢ºèªã—ã¦ãã ã•ã„ã€‚"
return false;
}
}

function createElement(tag, className, text = "") {
const element = document.createElement(tag);
element.className = className;
element.textContent = text;
return element;
}
