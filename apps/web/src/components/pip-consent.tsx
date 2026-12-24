/** What a learner agrees to before the first question to Pip. One copy, shown on /ask and in the lesson drawer. */
export function ConsentList() {
  return (
    <ul className="consent-list">
      <li>
        What you type, the earlier messages in the chat, the mode and lesson you pick, and matching lesson text are sent to{" "}
        <strong>Claude</strong>, an AI model made by Anthropic, to write Pip&rsquo;s answers and quiz questions. Neuronaut
        doesn&rsquo;t store them.
      </li>
      <li>Don&rsquo;t share personal information like your full name, address, school or passwords.</li>
      <li>Pip can make mistakes. Check important facts, just like the Verification Lab teaches.</li>
      <li>Pip explains and shows you how, but won&rsquo;t write graded work. Follow your class&rsquo;s AI rules.</li>
      <li>Ask Pip is for ages 13 and up.</li>
    </ul>
  );
}
