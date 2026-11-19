// Find the HTML elements we need
const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const chatMessages = document.getElementById("chat-messages");
const sendButton = document.getElementById("send-button");

// Store the conversation history for the current chat session
const conversationHistory = [];

// Roast-O-Meter elements
const roastPercentage = document.getElementById("roast-percentage");
const roastMeterFill = document.getElementById("roast-meter-fill");
const roastStatus = document.getElementById("roast-status");

// New Chat elements
const newChatButton = document.getElementById("new-chat-button");
const newChatDialog = document.getElementById("new-chat-dialog");
const cancelNewChat = document.getElementById("cancel-new-chat");
const confirmNewChat = document.getElementById("confirm-new-chat");

// Sidebar animation elements
const sidebarToggle = document.getElementById("sidebar-toggle");
const sidebar = document.getElementById("recent-chats-sidebar");

// Sidebar animation state
let sidebarOpen = true;
let sidebarAnimating = false;

// Current roast intensity
let roastLevel = 0;

// Listen for the user submitting the form
chatForm.addEventListener("submit", async function (event) {

  // Prevent the browser from refreshing the page
  event.preventDefault();

  // Get the message typed by the user
  const message = userInput.value.trim();

  // Ignore empty messages or submissions while SavAI is busy
  if (message === "" || sendButton.disabled) {
    return;
  }

  // Prevent multiple requests while SavAI is responding
  sendButton.disabled = true;
  sendButton.textContent = "Thinking...";

  // Display the user's message in the chat window
  addMessage(message, "user");

  // Clear the input box after sending
  userInput.value = "";

  // Save the user's message in conversation history
  conversationHistory.push({
    role: "user",
    content: message
  });

  // Keep conversation history within a manageable size
  if (conversationHistory.length > 40) {
    conversationHistory.splice(
      0,
      conversationHistory.length - 40
    );
  }

  // Display a temporary message while SavAI processes the request
  const loadingMessage = addMessage(
    "SavAI is judging your question... 💀",
    "assistant"
  );

  try {

    // Send the user's message to our C# backend
    const response = await fetch("/savai/ask", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        messages: conversationHistory
      })
    });

    // Convert the JSON response into a JavaScript object
    const data = await response.json();

    // Check whether the API request succeeded
    if (!response.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    // Replace the loading message with SavAI's actual reply
    loadingMessage.textContent = data.reply;

    // Save SavAI's successful response
    conversationHistory.push({
      role: "assistant",
      content: data.reply
    });

    // Update the Roast-O-Meter after a successful AI response
    updateRoastMeter();

  }

  catch (error) {

    // Remove the unanswered user message from conversation history
    conversationHistory.pop();

    // Display the error to the user
    loadingMessage.textContent =
      error.message || "SavAI is temporarily unavailable.";

  }

  finally {
    // Restore the Send button whether the request succeeds or fails
    sendButton.disabled = false;
    sendButton.textContent = "Send";

    // Let the user type another question immediately
    userInput.focus();
  }


});

// Create and display a new chat message
function addMessage(text, sender) {

  // Create a new HTML div element
  const messageElement = document.createElement("div");

  // Add the shared message class
  messageElement.classList.add("message");

  // Add a different class depending on who sent the message
  if (sender === "user") {
    messageElement.classList.add("user-message");
  } else {
    messageElement.classList.add("assistant-message");
  }

  // Set the text inside the message bubble
  messageElement.textContent = text;

  // Add the message to the conversation area
  chatMessages.appendChild(messageElement);

  // Automatically scroll to the newest message
  chatMessages.scrollTop = chatMessages.scrollHeight;

  return messageElement;
}


function updateRoastMeter() {

  // Increase roast intensity by 10%
  roastLevel = Math.min(roastLevel + 10, 100);

  // Update the percentage and progress bar
  roastPercentage.textContent = roastLevel + "%";
  roastMeterFill.style.width = roastLevel + "%";

  // Update the sarcastic status
  if (roastLevel <= 30) {
    roastStatus.textContent = "Mildly disrespectful. You're safe... for now.";
  }
  else if (roastLevel <= 60) {
    roastStatus.textContent = "SavAI is starting to lose patience with you. 💀";
  }
  else if (roastLevel <= 90) {
    roastStatus.textContent = "Emotional damage loading... 🔥";
  }
  else {
    roastStatus.textContent = "MAXIMUM ROAST. Your dignity has left the chat. ☠️";
  }
}


/* =========================
   NEW CHAT FUNCTIONALITY
========================= */

// Open confirmation dialog
newChatButton.addEventListener("click", function () {
  newChatDialog.showModal();
});

// Cancel: keep the current conversation
cancelNewChat.addEventListener("click", function () {
  newChatDialog.close();
});

// Confirm: start a fresh conversation
confirmNewChat.addEventListener("click", function () {

  // Clear conversation history
  conversationHistory.length = 0;

  // Remove existing chat messages
  chatMessages.innerHTML = "";

  // Display SavAI's welcome message in the new chat
  addMessage(
    "Yo Bruhh, You gonna ask something, or just sit there wasting electricity?",
    "assistant"
  );

  // Clear the input field
  userInput.value = "";

  // Reset the Roast-O-Meter
  roastLevel = 0;
  roastPercentage.textContent = "0%";
  roastMeterFill.style.width = "0%";
  roastStatus.textContent =
    "SavAI hasn't judged you yet. Give it a minute.";

  // Close the confirmation dialog
  newChatDialog.close();

  // Focus the input for the next question
  userInput.focus();
});


/* =========================
   SIDEBAR TOGGLE ANIMATION
   (crane.js runs the truck + crane sequences)
========================= */

const SIDEBAR_WIDTH = 260;

function finishClose() {
  sidebarOpen = false;

  // Keep the sidebar off-screen
  sidebar.style.transform = "translateX(-100%)";

  // Expand the chat into the available space
  document.body.style.transition = "";
  document.body.style.paddingLeft = "0";

  // Move the toggle button to the top-left
  sidebarToggle.style.transition = "";
  sidebarToggle.style.left = "12px";
  sidebarToggle.setAttribute("aria-expanded", "false");
  sidebarToggle.setAttribute("aria-label", "Open sidebar");
}

function finishOpen() {
  sidebarOpen = true;

  // Hand control back to the stylesheet (sidebar in place, chat shifted right)
  sidebar.style.transform = "";
  document.body.style.transition = "";
  document.body.style.paddingLeft = "";

  sidebarToggle.style.transition = "";
  sidebarToggle.style.left = "";
  sidebarToggle.setAttribute("aria-expanded", "true");
  sidebarToggle.setAttribute("aria-label", "Close sidebar");
}

sidebarToggle.addEventListener("click", async function () {

  // Prevent repeated clicks during animation
  if (sidebarAnimating) {
    return;
  }

  sidebarAnimating = true;
  sidebarToggle.disabled = true;

  const opening = !sidebarOpen;
  const isMobile = window.matchMedia("(max-width: 600px)").matches;
  const reduceMotion =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  try {
    if (!reduceMotion && !isMobile && window.runCraneTow) {
      if (opening) {
        // Crane hoists the sidebar in from the top-left corner
        await window.runCraneOpen(sidebar, {
          onPullStart: function (ms) {
            // Slide the chat and the toggle button over in sync with the pull
            document.body.style.transition = "padding-left " + ms + "ms ease-in-out";
            document.body.style.paddingLeft = SIDEBAR_WIDTH + "px";
            sidebarToggle.style.transition =
              "left " + ms + "ms ease-in-out, background-color 0.2s ease";
            sidebarToggle.style.left = "202px";
          }
        });
      } else {
        // Truck tows the sidebar away
        await window.runCraneTow(sidebar);
      }
    }
  } finally {
    if (opening) {
      finishOpen();
    } else {
      finishClose();
    }
    sidebarAnimating = false;
    sidebarToggle.disabled = false;
  }
});
