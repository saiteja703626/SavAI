# SavAI 🔥

**Smart answers. Zero chill.**

SavAI is a sarcastic, roast-style AI chatbot built as a full-stack portfolio project. It combines a **C# / ASP.NET Core (.NET 10)** backend with a responsive **HTML, CSS, JavaScript, and SVG** frontend, using the **Google Gemini API** to generate answers. Its goal is to be genuinely helpful while keeping a playful, irreverent personality.

> SavAI is a demonstration project, not an official Google product. AI-generated answers can be inaccurate; verify important information.

## Features

### AI chat
- Multi-turn conversations: sends recent user and assistant messages to the backend for context.
- Custom SavAI personality configured through Gemini's `systemInstruction`: sarcasm, creative roasts, helpful explanations, and context-sensitive tone.
- Rich response formatting: paragraphs, headings, bold text, numbered/bulleted lists, Markdown tables, code blocks, and mathematical equations.
- Markdown rendered with **Marked**, sanitised with **DOMPurify**, and equations typeset with **KaTeX**.
- Automatic scrolling to the latest reply; multiline, auto-growing input with **Enter to send** and **Shift+Enter for a newline**.
- Send button disabled while processing; visible loading and error messages.
- **New Chat** confirmation dialog clears the current conversation and resets the Roast-O-Meter.
- Conversation history is maintained in browser memory for the active session, not a persistent chat database.

### Interactive interface
- **Roast-O-Meter** with an animated progress bar and changing status text.
- Collapsible **Recent Chats** sidebar with playful fake chat entries and interactive responses.
- Custom **SVG tow truck and telescoping crane** animations for opening and closing the sidebar, including animated wheels, outriggers, cable, hook, and lifting eye.
- Crane movement coordinated with the sidebar and main chat layout; both directions use the top lifting point, with a brief settling shake after opening.
- Truck ground alignment follows the chat container's lower edge.
- **Explore Features** dialog and **About Me** animated portal experience with a sorcerer.
- Animated website visitors/characters, including a fly, cockroach, UFO, truck, ghost, Grim Reaper, and the seated **Hoodie Guy**, with interactive speech/quotes.
- Responsive desktop/mobile layout, mobile icon controls, styled chat scrollbar, and larger reading area for long AI replies.
- Custom SVG favicon and dark charcoal/orange visual theme.

### Backend and resilience
- ASP.NET Core minimal API endpoint: **`POST /savai/ask`**.
- Server-side Gemini API integration via **`IHttpClientFactory`** and `HttpClient`.
- API key loaded from configuration, not hardcoded in frontend JavaScript.
- Input validation: nonempty conversation; maximum 50 messages per request; maximum 4,000 characters per message; only `user`/`assistant` roles; final message must be from the user.
- JSON error responses for invalid requests, upstream failures, rate limits, timeouts, and network errors.
- Limited retries for temporary Gemini **503** and **429** responses, with short backoff and respect for reasonable `Retry-After` values.
- Static frontend served directly by ASP.NET Core.
- Development OpenAPI support; the original project template may also include a sample `/weatherforecast` endpoint.

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | C#, .NET 10, ASP.NET Core minimal APIs |
| AI provider | Google Gemini API (`gemini-3.1-flash-lite` in the current backend) |
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Graphics and animation | SVG, CSS animations, JavaScript `requestAnimationFrame` |
| Markdown | Marked |
| HTML sanitisation | DOMPurify |
| Math rendering | KaTeX |
| Local configuration | .NET User Secrets |
| Development | VS Code, .NET CLI, Git/GitHub |

The current rich-text HTML references Marked, DOMPurify, and KaTeX from **jsDelivr CDN**; internet access is required to load those assets unless they are bundled locally.

## Project structure

```text
SavAI/
├── Program.cs              # ASP.NET Core API and Gemini integration
├── SavAI.csproj             # .NET project file (name may vary)
├── appsettings.json         # Non-secret application settings
└── wwwroot/
    ├── index.html           # Chat layout, dialogs and SVG crane stage
    ├── index.css            # Main styling and responsive layout
    ├── index.js             # Chat handling, Markdown rendering and sidebar control
    ├── crane.js             # Tow truck, boom, hook and sidebar animation
    ├── features.js          # Explore Features interactions
    ├── portal.js            # About Me portal experience
    ├── chats.js             # Interactive mock recent chats
    ├── wanderers.js         # Animated visitors and their interactions
    ├── wanderers.css        # Visitor and Hoodie Guy styling
    └── favicon.svg          # Site icon
```

Additional image, animation, and supporting assets may be present under `wwwroot/`.

## Run locally

**Prerequisites:** .NET 10 SDK, a Gemini API key, and an internet connection.

1. Clone the repository and enter the project folder:

   ```powershell
   git clone https://github.com/YOUR_USERNAME/SavAI.git
   cd SavAI
   ```

2. Configure the API key using .NET User Secrets (run from the directory containing the `.csproj`):

   ```powershell
   dotnet user-secrets init
   dotnet user-secrets set "Gemini:ApiKey" "YOUR_GEMINI_API_KEY"
   ```

3. Restore and start:

   ```powershell
   dotnet restore
   dotnet run
   ```

4. Open the localhost address printed by `dotnet run` (for example, `http://localhost:5084`).

### API example

```http
POST /savai/ask
Content-Type: application/json

{
  "messages": [
    { "role": "user", "content": "Explain Newton's second law." }
  ]
}
```

Successful responses return JSON containing a `reply` string. Failed requests return a JSON error object (or a standard problem response for some server configuration errors).

## Security and deployment notes

- **Never commit a Gemini API key.** Keep secrets in .NET User Secrets locally and environment variables or the hosting platform's secret manager in production.
- The equivalent environment variable name is `Gemini__ApiKey` (double underscore).
- Check staged changes before committing: `git diff --cached` and `git status`.
- Do not commit `bin/`, `obj/`, `.vs/`, `.env`, `secrets.json`, or any file containing credentials.
- The backend is required: **GitHub Pages alone cannot run the ASP.NET Core API**. Host the .NET application on an ASP.NET Core-capable service, or host the frontend separately and configure it to call a deployed backend with appropriate CORS settings.
- For a public deployment, add/verify production protections such as server-side rate limiting, request-size limits, logging without sensitive data, and appropriate CORS policy. The client-side disabled Send button is not a substitute for server-side controls.
- Review the Gemini model's availability, usage quotas, and pricing before deployment; free-tier availability can change.

## Development and testing checklist

- [ ] Local `dotnet build` and `dotnet run` succeed.
- [ ] Gemini answers simple questions and maintains conversation context.
- [ ] Markdown paragraphs, tables, code blocks, and KaTeX equations render correctly.
- [ ] Rich-text rendering does not execute HTML/scripts from model output.
- [ ] New Chat clears history and resets the Roast-O-Meter.
- [ ] Sidebar opens and closes with the truck/hook animation and chat layout moves in sync.
- [ ] Truck wheels align with the chat window border; top hook connects in both directions; sidebar settles after opening.
- [ ] Explore Features, About Me portals, mock chats, and animated visitors work.
- [ ] Desktop and mobile layouts, scrollbar, and long responses are readable.
- [ ] API key and other secrets are absent from the Git commit.

## Creator

Created by **Saiteja Ravella (Nani)** as a personal software engineering and AI integration project.

Portfolio: [My Lounge](https://saitejar.com)

---

*Helpful enough to answer. Savage enough to make you regret asking.*
