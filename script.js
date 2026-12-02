

const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");

const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const closeMenuBtn = document.getElementById("closeMenuBtn");
const newChatBtn = document.getElementById("newChatBtn");
const chatHistory = document.getElementById("chatHistory");

const STORAGE_KEY = "mhs_ai_conversations";

let conversations = [];
let currentChat = null;

// Save chats
function saveChats() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(conversations)
    );
}

// Welcome message
function welcomeMessage() {
    return {
        role: "bot",
        text: "আসসালামু আলাইকুম! 👋 আমি MHS AI। তোমাকে কীভাবে সাহায্য করতে পারি?"
    };
}

// Load saved chats
function loadChats() {
    try {
        conversations = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        ) || [];
    } catch {
        conversations = [];
    }

    if (conversations.length > 0) {
        currentChat = conversations[0];
    } else {
        createNewChat();
        return;
    }

    renderChat();
    renderHistory();
}

// New chat
function createNewChat() {
    currentChat = {
        id: Date.now(),
        title: "নতুন চ্যাট",
        messages: [welcomeMessage()]
    };

    conversations.unshift(currentChat);

    saveChats();
    renderChat();
    renderHistory();

    sidebar.classList.remove("open");
    userInput.value = "";
}

// Display messages
function renderChat() {
    chatBox.innerHTML = "";

    currentChat.messages.forEach(msg => {
        const div = document.createElement("div");
        div.className = "message " + msg.role;
        div.textContent = msg.text;
        chatBox.appendChild(div);
    });

    chatBox.scrollTop = chatBox.scrollHeight;
}

// Display history
function renderHistory() {
    chatHistory.innerHTML = "";

    conversations.forEach(chat => {
        const btn = document.createElement("button");
        btn.textContent = chat.title;
        btn.style.width = "100%";
        btn.style.textAlign = "left";
        btn.style.background = "#283d70";

        btn.addEventListener("click", () => {
            currentChat = chat;
            renderChat();
            sidebar.classList.remove("open");
        });

        chatHistory.appendChild(btn);
    });
}

// Menu
menuBtn.addEventListener("click", () => {
    sidebar.classList.add("open");
});

closeMenuBtn.addEventListener("click", () => {
    sidebar.classList.remove("open");
});

newChatBtn.addEventListener("click", createNewChat);

// Send message
async function sendMessage() {
    const message = userInput.value.trim();

    if (!message || sendBtn.disabled) return;

    currentChat.messages.push({
        role: "user",
        text: message
    });

    if (currentChat.title === "নতুন চ্যাট") {
        currentChat.title = message.slice(0, 25);
    }

    saveChats();
    renderChat();
    renderHistory();

    userInput.value = "";
    sendBtn.disabled = true;

    const botMessage = {
        role: "bot",
        text: "MHS AI উত্তর তৈরি করছে..."
    };

    currentChat.messages.push(botMessage);
    saveChats();
    renderChat();

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ message })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.reply || "সমস্যা হয়েছে");
        }

        botMessage.text = data.reply;

    } catch (error) {
        botMessage.text =
            "দুঃখিত! সার্ভারের সঙ্গে যোগাযোগ করা যাচ্ছে না।";

        console.error(error);

    } finally {
        saveChats();
        renderChat();
        renderHistory();
        sendBtn.disabled = false;
    }
}

sendBtn.addEventListener("click", sendMessage);

userInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        sendMessage();
    }
});

// Start
loadChats();
