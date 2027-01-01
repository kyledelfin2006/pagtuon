/**
 * The start and the end of scenario 001, for visitors without an account. The API only shows scenarios to people who are
 * logged in, so the text is repeated here. A test checks that it still matches the content file.
 */
export const landingScenario = {
  title: 'Something went wrong',
  skill: 'Can return useful API errors',
  messages: [
    { from: 'Aling Nena', role: 'Customer', text: "My payment failed and it only says 'Something went wrong'. What do I do?" },
    { from: 'Sir Ramon', role: 'CEO', text: "It's payday. We can't look broken today." },
    { from: "Ma'am Reyes", role: 'Product Manager', text: 'Customers need to know why it failed and what to do next.' },
    {
      from: 'Ate Liza',
      role: 'Customer Support',
      text: "I have 37 of these today. I can't tell them anything either, because I see the same message.",
    },
    { from: 'Kuya Migs', role: 'Senior Developer', text: 'Check the logs before you touch anything.' },
  ],
  /** The line of the log that matters, without its time. */
  log: 'POST /payments 500 InsufficientBalanceException',
  question: 'What is the actual problem?',
  choices: [
    { id: 'a', text: 'The server is down', correct: false, feedback: 'The server received the request and replied.' },
    {
      id: 'b',
      text: 'An expected case is returned as a server error',
      correct: true,
      feedback: "Right. A low balance isn't a server crash.",
    },
    {
      id: 'c',
      text: 'The payment worked, but the app shows an error message anyway',
      correct: false,
      feedback: 'The log says InsufficientBalanceException, so the payment was refused.',
    },
  ],
  spot: {
    question: 'Which line hides the real reason?',
    lines: [
      'try {',
      '  return ResponseEntity.ok(service.pay(request));',
      '} catch (Exception e) {',
      '  return ResponseEntity.status(500).body("Something went wrong");',
      '}',
    ],
    correctLine: 4,
    feedback: {
      correct: 'Yes. Every failure becomes the same 500 and the same message.',
      incorrect: 'Look for where the response to the customer is decided.',
    },
  },
  /** From the ticket, and the time from the log. */
  payment: { amount: '500 pesos', balance: '320 pesos', time: '9:14' },
  /** What the customer reads once the scenario is finished. */
  clearMessage: 'Your balance is too low. Cash in and try again.',
}

/** Every scenario by module, in the order they are played in. */
export const landingModules = [
  {
    module: 'rest-apis',
    scenarios: [
      { title: 'Something went wrong', skill: 'Can return useful API errors', difficulty: 'Beginner' },
      { title: 'The vanishing payees', skill: 'Can design URLs that are safe to open', difficulty: 'Beginner' },
      { title: 'Logged out again', skill: 'Can keep an API working across several servers', difficulty: 'Intermediate' },
      { title: 'Charged twice', skill: 'Can make payments safe to retry', difficulty: 'Intermediate' },
      { title: "Someone else's balance", skill: 'Can keep personal answers out of shared caches', difficulty: 'Intermediate' },
      { title: 'The missing QR codes', skill: "Can tell 'not found' from 'could not check'", difficulty: 'Advanced' },
      { title: 'One balance, spent twice', skill: 'Can protect a balance from simultaneous requests', difficulty: 'Advanced' },
    ],
  },
  {
    module: 'databases',
    scenarios: [
      { title: 'The empty list', skill: 'Can find records with missing values', difficulty: 'Beginner' },
      { title: 'The same limit for everyone', skill: 'Can recover from a wrong change to live data', difficulty: 'Intermediate' },
      { title: 'Too good to be true', skill: 'Can get the right total from joined tables', difficulty: 'Intermediate' },
      { title: 'The page that grew slow', skill: 'Can find and fix a slow query', difficulty: 'Intermediate' },
      { title: 'The generous offer', skill: 'Can notice what a summary leaves out', difficulty: 'Intermediate' },
      { title: 'The statement that changed', skill: 'Can keep old records true when a price changes', difficulty: 'Intermediate' },
      { title: 'The empty wallet', skill: 'Can add a rule to data that already breaks it', difficulty: 'Intermediate' },
      { title: 'Closed on Sunday', skill: 'Can put a sale on the right day', difficulty: 'Intermediate' },
      { title: 'Half a transfer', skill: 'Can keep both halves of a transfer together', difficulty: 'Intermediate' },
    ],
  },
  {
    module: 'testing',
    scenarios: [
      {
        title: 'The rule that blocked nobody',
        skill: 'Can write a check that fails when the feature is broken',
        difficulty: 'Beginner',
      },
      { title: 'The first day', skill: 'Can test a rule exactly at its edge', difficulty: 'Beginner' },
      {
        title: 'The server nobody rehearsed',
        skill: 'Can tell which parts a test really ran',
        difficulty: 'Intermediate',
      },
      { title: '"Arrived", says the app', skill: 'Can notice what a fake never says', difficulty: 'Intermediate' },
      {
        title: 'The three who were missed',
        skill: 'Can start a fix with a test that fails for the right reason',
        difficulty: 'Intermediate',
      },
      { title: 'Only before breakfast', skill: 'Can find the pattern behind an unreliable test', difficulty: 'Intermediate' },
    ],
  },
  {
    module: 'running-software',
    scenarios: [
      { title: 'The loudest line', skill: 'Can follow one request through a busy log', difficulty: 'Beginner' },
      {
        title: 'The log that knew too much',
        skill: 'Can write a log line that helps and gives nothing away',
        difficulty: 'Beginner',
      },
      { title: 'Renewed, but not in use', skill: 'Can tell a changed file from a setting in use', difficulty: 'Intermediate' },
      { title: 'The way back', skill: 'Can release a change that old and new versions survive', difficulty: 'Intermediate' },
      { title: 'The backup that never was', skill: 'Can set an alarm for what did not happen', difficulty: 'Intermediate' },
      {
        title: 'Charged twice, right now',
        skill: 'Can stop the harm before looking for the cause',
        difficulty: 'Intermediate',
      },
    ],
  },
]
