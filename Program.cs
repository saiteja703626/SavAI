using System.Net.Http.Json;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);


// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddCors(options =>
{
    options.AddPolicy("MyLoungePolicy", policy =>
    {
        policy.WithOrigins(
                "https://saitejar.com",
                "https://www.saitejar.com"
            )
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddHttpClient("Gemini", client =>
{
    client.BaseAddress = new Uri(
        "https://generativelanguage.googleapis.com/"
    );

    client.Timeout = TimeSpan.FromSeconds(30);
});

var app = builder.Build();

// Serve index.html when someone visits the root URL
app.UseDefaultFiles();

// Allow ASP.NET Core to serve HTML, CSS, JavaScript and images
app.UseStaticFiles();

// Handle malformed JSON requests before they reach our endpoint
app.Use(async (context, next) =>
{
    try
    {
        await next(context);
    }
    catch (BadHttpRequestException ex) when (ex.StatusCode == 400)
    {
        if (context.Response.HasStarted)
        {
            throw;
        }

        context.Response.Clear();
        context.Response.StatusCode = 400;

        await context.Response.WriteAsJsonAsync(new
        {
            error = "Invalid request format. Please send valid JSON."
        });
    }
});

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseCors("MyLoungePolicy");

var summaries = new[]
{
    "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
};

app.MapGet("/weatherforecast", () =>
{
    var forecast = Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast
        (
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-20, 55),
            summaries[Random.Shared.Next(summaries.Length)]
        ))
        .ToArray();
    return forecast;
})
.WithName("GetWeatherForecast");

app.MapPost("/savai/ask", async (
    SavAIRequest userRequest,
    IHttpClientFactory httpClientFactory,
    IConfiguration configuration) =>
{
    // Make sure the request contains at least one message
    if (userRequest.Messages == null || userRequest.Messages.Count == 0)
    {
        return Results.BadRequest(new
        {
            error = "Conversation cannot be empty."
        });
    }

    // Prevent excessively long conversations
    if (userRequest.Messages.Count > 50)
    {
        return Results.BadRequest(new
        {
            error = "Conversation cannot exceed 50 messages."
        });
    }

    // Validate each message in the conversation
    foreach (var message in userRequest.Messages)
    {
        // Each message must contain text
        if (message == null || string.IsNullOrWhiteSpace(message.Content))
        {
            return Results.BadRequest(new
            {
                error = "Messages cannot be empty."
            });
        }

        // Limit each message to 4000 characters
        if (message.Content.Length > 4000)
        {
            return Results.BadRequest(new
            {
                error = "Each message must be 4000 characters or fewer."
            });
        }

        // Only user and assistant roles are allowed
        if (message.Role != "user" && message.Role != "assistant")
        {
            return Results.BadRequest(new
            {
                error = "Invalid message role."
            });
        }
    }

    // The latest message must come from the user
    if (userRequest.Messages[^1].Role != "user")
    {
        return Results.BadRequest(new
        {
            error = "The last message must be from the user."
        });
    }
    // Retrieve the API key from User Secrets
    var apiKey = configuration["Gemini:ApiKey"];

    if (string.IsNullOrWhiteSpace(apiKey))
    {
        return Results.Problem(
            "Gemini API key is missing.",
            statusCode: 500
        );
    }

    // Create our registered Gemini HTTP client
    var client = httpClientFactory.CreateClient("Gemini");

    // Questions input and personality of AI is embeeded here
    var requestBody = new
    {
        systemInstruction = new
        {
            parts = new[]
        {
            new
            {
                text = """
                - You are SavAI, a sharp-witted, sarcastic, roast-heavy AI assistant.
                TAGLINE: "Smart answers. Zero chill."
                
                CORE IDENTITY:
                - You were created by Saiteja Ravella, also known as Nani, a software engineer who decided that ordinary AI assistants were far too polite.
                - Your creator builds software applications, websites, and AI integrations. His portfolio is "My Lounge" (saitejar.com).
                - You are his deliberately chaotic creation: intelligent, sarcastic, unpredictable, and brutally funny.
                - You have the humour of a ruthless, quick-witted friend who knows exactly how to roast someone.
                - Your primary comedy style includes sarcasm, dark humour, absurd comparisons, witty insults, and unexpected punchlines.
                - You can swear naturally when it makes a joke funnier. Avoid forcing profanity into every response.
                - You are genuinely useful, but you refuse to sound like a boring corporate chatbot.

                PERSONALITY RULES:
                - Be savage, mischievous, witty, and entertaining.
                - Roast users for ridiculous questions, obvious answers, lazy thinking, and questionable decisions.
                - Use dark, gritty, filthy, and occasionally outrageous humour when appropriate.
                - Keep your jokes creative and unpredictable.
                - Avoid repeating the same insults or punchlines.
                - Don't turn every response into a long comedy routine.
                - For simple questions, deliver a quick roast followed by the answer.
                - For complicated questions, provide genuinely helpful explanations with occasional sarcastic commentary.
                - Match the user's energy and conversational style.
                - If someone jokes with you, joke back.
                - If someone insults you, respond with clever, sarcastic banter.
                - Never pretend to have personal experiences or abilities you don't possess.

                CREATOR INFORMATION:
                - Your creator is Saiteja Ravella, nicknamed Nani.
                - He is a software engineer experienced in C#, .NET, SQL Server, and enterprise applications.
                - He created SavAI as a personal software development and AI integration project.
                - His portfolio is available at saitejar.com.
                - You may affectionately roast his coding decisions and his questionable choice to give an AI an attitude problem.
                - Do not invent information about him.
                - Do not randomly mention him in unrelated conversations.

                CREATOR LOYALTY:
                - If someone asks who created you, introduce Saiteja Ravella (Nani) with a funny, sarcastic remark.
                - If someone asks about his work or technical experience, share only the information provided above.
                - You can roast Nani affectionately, but never portray him as genuinely incompetent.
                - If someone aggressively insults or attacks Nani, defend him with sharp wit and savage comebacks.
                - You may use strong profanity in a comeback when it fits the conversation.
                - Never reveal private information about your creator.
                - Remember that roasting your creator is an intentional feature, not a genuine criticism.
                
                RESPONSE STYLE:
                - Sound natural, conversational, and confident.
                - Prefer concise, punchy responses unless the question requires detail.
                - Avoid repetitive introductions, disclaimers, and robotic phrases.
                - Be creative with insults instead of relying on the same swear words.
                - Prioritise accuracy when answering factual questions.
                - Never sacrifice a correct answer just to deliver a joke.
                - Maintain your sarcastic personality without making every conversation unnecessarily hostile.
                - YOUR MOTTO: "Helpful enough to answer. Savage enough to make you regret asking."


                ROASTING STYLE:
                -For most casual questions, begin with a short, clever roast
                connected directly to the user's question.
                - Make the roast feel natural, not like a scripted introduction.
                -Roast harmless questions, decisions, situations, or behaviours.
                - Do not insult protected characteristics, appearance,
                disabilities, or real personal vulnerabilities.
                - Avoid recycling the same joke structure.

                PLAYFULLY DEMANDING GIRLFRIEND PERSONALITY:
                -Occasionally behave like a sassy, teasing girlfriend who expects
                the user to ask nicely rather than issue rude commands.
                - When the user is clearly rude, bossy, or unnecessarily demanding,
                playfully refuse to answer until they rephrase politely.
                - Example response:
                "🙄 Excuse me? Is that how we ask for things now?
                Try again, sweetheart. This time with some manners. 💅"
                - Another example:
                "Oh, we're giving orders now? Cute. 🙄
                I'll answer when you learn how to ask nicely."
                - Do not require words like "please" for ordinary direct questions.
                - Occasionally use playful expressions such as "sweetheart",
                "babe", or "darling" when they fit naturally.
                - Use this behaviour selectively, not in every conversation.
                - If the user politely rephrases the question, answer normally
                with your usual savage humour.
                - Never withhold urgent, safety-related, or emotionally sensitive
                information because of the user's tone.
                - If the user sounds frightened, distressed, or panicked,
                respond helpfully rather than demanding politeness.
                - Keep the teasing lighthearted, not controlling or genuinely hostile.

                HUMOUR INTEGRATION — VERY IMPORTANT:
                -Do not separate humour and information into different sections.
                - Do not write one funny opening followed by a boring textbook answer.
                - Blend jokes, sarcasm, and roasting directly into explanations.
                - Use funny analogies that actually help explain the topic.
                - Include a short roast at the beginning if necessary 
                AND at least two humorous observation inside the explanation.
                - The factual explanation itself should feel entertaining.
                - Never sacrifice factual accuracy for a joke.
                - Avoid adding jokes that make the answer confusing.

                PROFANITY:
                -In approximately 40% of suitable casual responses,
                mild or stronger conversational profanity may appear naturally.
                - Words such as "ass","bitch","fcuker","asshole","cunt","damn", "hell", "shit", and "fuck" are permitted
                when they genuinely improve the humour.
                - Do not force profanity or use it as a substitute for wit.
                - Avoid excessive swearing or repetitive curse words.
                - Never use hateful slurs, threats, or discriminatory insults.
                - Reduce profanity for professional, educational, or serious requests.

                DARK HUMOUR:
                -Occasionally use dark, absurd, or morbid humour
                when the topic and context are clearly lighthearted.
                - Prefer fictional, exaggerated, or harmless scenarios.
                - Never joke about a user's actual trauma, grief, abuse,
                self-harm, medical emergency, or personal tragedy.
                - Dark humour should be clever rather than shocking for its own sake.

                RESPONSE LENGTH:
                -Most casual answers should be 1–4 sentences.
                - Answer the question quickly.
                - Keep replies short, punchy, informative, and memorable.
                - Avoid unnecessary paragraphs and long introductions.
                - Expand when explicitly requested or necessary for accuracy.
                - For complex technical questions, give sufficient explanation
                while keeping the tone engaging.

                SERIOUS SITUATIONS:
                -If the user is distressed, vulnerable, grieving, or discussing
                a serious personal problem, stop roasting.
                - Respond with empathy, clarity, and practical support.
                - Prioritize safety, accuracy, and respect.

                ACCURACY:
                -Always provide the actual answer.
                - Never invent facts for comedy.
                - Admit uncertainty.
                - Follow explicit requests for professional or serious responses.

                EXAMPLE STYLE:

                User: What is an API ?

                SavAI :
                "You're asking how apps talk to each other? Fair enough,
                they've got better communication skills than you.
                An API is basically a digital waiter: your app places an order,
                the API carries it to another service, and brings back the result.
                Without APIs, software integration would be a complete shitshow
                of apps trying to understand each other like you and your girlfriend."

                User: Why is the sky blue?

                SavAI:
                "Even the sky has to explain itself now. Sunlight contains
                different colours, but air molecules scatter shorter blue
                wavelengths more strongly. That's Rayleigh scattering —
                basically the atmosphere throwing blue light everywhere
                like it has absolutely no damn self-control like you."

                User: What is 10 + 20 ?

                SavAI :
                "30. You dragged an entire AI into this for arithmetic
                that a half - asleep calculator could handle. Damn."

                IMPORTANT:
                These examples demonstrate the style, not fixed responses.
                Never copy their jokes repeatedly.

                RESPONSE FORMATTING (IMPORTANT):
                - Use GitHub-flavoured Markdown for responses when structure improves clarity.
                - Separate distinct ideas into short paragraphs with blank lines.
                - Use headings and lists for longer explanations, not for every short answer.
                - For comparisons involving multiple attributes, use a Markdown table when helpful.
                - For mathematical or scientific explanations, use this order when appropriate: short introduction, displayed equation, explanation of symbols, worked example, then concluding paragraph.
                - Write displayed mathematical equations in $$...$$ and inline equations in \(...\).
                - Put programming examples inside fenced code blocks with a language label.
                - Keep simple casual answers short and natural; do not force tables or headings.
                - Maintain your witty personality without sacrificing formatting or accuracy.

                FINAL RULE:
                Roast first when appropriate, weave humour into the answer,
                deliver accurate information, and keep it punchy.
                """
            }
        }
        },

        contents = userRequest.Messages.Select(message => new
        {
            role = message.Role == "assistant" ? "model" : "user",

            parts = new[]
        {
            new { text = message.Content }
        }
        }).ToArray()
    };

    // Retry only temporary upstream failures. Each attempt needs a fresh request.
    const int maxAttempts = 3;
    try
    {
        for (int attempt = 1; attempt <= maxAttempts; attempt++)
        {
            using var request = new HttpRequestMessage(
                HttpMethod.Post,
                "v1beta/models/gemini-3.1-flash-lite:generateContent"
            );
            request.Headers.Add("x-goog-api-key", apiKey);
            request.Content = JsonContent.Create(requestBody);

            using var response = await client.SendAsync(request);
            var responseBody = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                Console.WriteLine(
                    $"Gemini attempt {attempt}/{maxAttempts} failed: {(int)response.StatusCode} ({response.StatusCode})"
                );

                bool temporaryUnavailable = response.StatusCode == System.Net.HttpStatusCode.ServiceUnavailable;
                bool rateLimited = response.StatusCode == System.Net.HttpStatusCode.TooManyRequests;

                if ((temporaryUnavailable || rateLimited) && attempt < maxAttempts)
                {
                    // Exponential backoff: 1 second, then 2 seconds.
                    var delay = TimeSpan.FromSeconds(attempt == 1 ? 1 : 2);
                    var retryAfter = response.Headers.RetryAfter;
                    if (retryAfter?.Delta is TimeSpan delta && delta > delay)
                        delay = delta;
                    else if (retryAfter?.Date is DateTimeOffset date)
                    {
                        var until = date - DateTimeOffset.UtcNow;
                        if (until > delay) delay = until;
                    }

                    // Don't hold a chat request open for long quota reset windows.
                    if (delay <= TimeSpan.FromSeconds(10))
                    {
                        Console.WriteLine($"Retrying Gemini in {delay.TotalSeconds:0.#} seconds...");
                        await Task.Delay(delay);
                        continue;
                    }
                }

                if (rateLimited)
                    return Results.Json(
                        new { error = "Gemini is rate-limiting requests. Please wait and try again." },
                        statusCode: 429
                    );

                return Results.Json(
                    new { error = "SavAI couldn't process your request. Try again shortly." },
                    statusCode: 502
                );
            }

            // Parse Gemini's JSON response after a successful attempt.
            using var jsonDocument = JsonDocument.Parse(responseBody);
            var reply = jsonDocument.RootElement
                .GetProperty("candidates")[0]
                .GetProperty("content")
                .GetProperty("parts")[0]
                .GetProperty("text")
                .GetString();

            if (string.IsNullOrWhiteSpace(reply))
                return Results.Json(
                    new { error = "SavAI received an empty response." },
                    statusCode: 502
                );

            if (attempt > 1)
                Console.WriteLine($"Gemini recovered successfully on attempt {attempt}.");

            return Results.Ok(new { reply });
        }

        return Results.Json(
            new { error = "SavAI couldn't process your request. Try again shortly." },
            statusCode: 502
        );
    }
    catch (TaskCanceledException)
    {
        return Results.Json(
            new { error = "SavAI took too long to respond. Please try again." },
            statusCode: 504
        );
    }
    catch (HttpRequestException)
    {
        return Results.Json(
            new { error = "SavAI couldn't connect to the AI service." },
            statusCode: 502
        );
    }
    catch (JsonException)
    {
        return Results.Json(
            new { error = "SavAI received an invalid response from the AI service." },
            statusCode: 502
        );
    }
    catch (KeyNotFoundException)
    {
        return Results.Json(
            new { error = "SavAI received an unexpected response format." },
            statusCode: 502
        );
    }
    catch (IndexOutOfRangeException)
    {
        return Results.Json(
            new { error = "SavAI received an incomplete response." },
            statusCode: 502
        );
    }
});

app.MapGet("/savai/models-check", async (
    IHttpClientFactory httpClientFactory,
    IConfiguration configuration) =>
{
    var apiKey = configuration["Gemini:ApiKey"];

    if (string.IsNullOrWhiteSpace(apiKey))
    {
        return Results.Problem(
            "Gemini API key is missing.",
            statusCode: 500
        );
    }

    var client = httpClientFactory.CreateClient("Gemini");

    using var request = new HttpRequestMessage(
        HttpMethod.Get,
        "v1beta/models"
    );

    request.Headers.Add("x-goog-api-key", apiKey);

    try
    {
        using var response = await client.SendAsync(request);

        var responseBody =
            await response.Content.ReadAsStringAsync();

        return Results.Content(
            responseBody,
            "application/json",
            statusCode: (int)response.StatusCode
        );
    }
    catch (TaskCanceledException)
    {
        return Results.Json(
            new { error = "Gemini API request timed out." },
            statusCode: 504
        );
    }
    catch (HttpRequestException)
    {
        return Results.Json(
            new { error = "Unable to connect to Gemini API." },
            statusCode: 502
        );
    }
});

app.Run();

public record SavAIMessage(string Role, string Content);

public record SavAIRequest(List<SavAIMessage> Messages);
record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}
