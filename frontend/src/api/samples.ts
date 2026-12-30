// Real responses of the API. Written by ApiSamplesTest in the backend: do not edit by hand.
// Nothing imports this file. It exists so that the type check compares types.ts with the API.
import type * as Api from './types'

export const registered: Api.User = {
  "id" : 1,
  "email" : "learner@example.com",
  "displayName" : "Learner",
  "role" : "USER"
}

export const loggedIn: Api.User = {
  "id" : 1,
  "email" : "learner@example.com",
  "displayName" : "Learner",
  "role" : "USER"
}

export const profile: Api.Profile = {
  "displayName" : "Learner",
  "email" : "learner@example.com",
  "role" : "USER",
  "createdAt" : "2026-01-01T00:00:00Z"
}

export const track: Api.Track = {
  "scenarios" : [ {
    "id" : "first",
    "title" : "First scenario",
    "module" : "module-one",
    "skill" : "Skill one",
    "difficulty" : "beginner",
    "xp" : 100,
    "status" : "open",
    "opening" : {
      "from" : "Ana",
      "role" : "Manager",
      "text" : "Said to everyone",
      "channel" : "group"
    }
  }, {
    "id" : "second",
    "title" : "Second scenario",
    "module" : "module-one",
    "skill" : "Skill two",
    "difficulty" : "advanced",
    "xp" : 100,
    "status" : "locked",
    "opening" : {
      "from" : "Ana",
      "role" : "Manager",
      "text" : "Next problem",
      "channel" : "group"
    }
  }, {
    "id" : "third",
    "title" : "Third scenario",
    "module" : "module-two",
    "skill" : "Skill three",
    "difficulty" : "beginner",
    "xp" : 100,
    "status" : "open",
    "opening" : {
      "from" : "Ana",
      "role" : "Manager",
      "text" : "A problem in another module",
      "channel" : "group"
    }
  } ]
}

export const choiceStep: Api.Scenario = {
  "id" : "first",
  "title" : "First scenario",
  "skill" : "Skill one",
  "xp" : 100,
  "status" : "open",
  "messages" : [ {
    "from" : "Ana",
    "role" : "Manager",
    "text" : "Said to everyone",
    "channel" : "group"
  }, {
    "from" : "Ben",
    "role" : "Developer",
    "text" : "Said in private",
    "channel" : "direct"
  } ],
  "evidence" : [ {
    "type" : "ticket",
    "content" : "Ticket text"
  } ],
  "stepNumber" : 1,
  "stepCount" : 3,
  "currentStep" : {
    "id" : "pick",
    "type" : "choice",
    "question" : "Pick the right one",
    "choices" : [ {
      "id" : "a",
      "text" : "Wrong"
    }, {
      "id" : "b",
      "text" : "Right"
    } ],
    "nextHint" : {
      "level" : 1,
      "from" : "Ben",
      "cost" : 10
    },
    "suggestHint" : false
  },
  "requiredLessonId" : null,
  "revealedHints" : [ ]
}

export const hint: Api.Hint = {
  "stepId" : "pick",
  "level" : 1,
  "from" : "Ben",
  "text" : "SECRET hint pick 1",
  "cost" : 10
}

export const wrongAnswer: Api.AnswerResult = {
  "correct" : false,
  "feedback" : "SECRET feedback pick a",
  "xpEarned" : null,
  "nextStepId" : "pick"
}

export const rightAnswer: Api.AnswerResult = {
  "correct" : true,
  "feedback" : "SECRET feedback pick b",
  "xpEarned" : null,
  "nextStepId" : "spot"
}

export const lessonRequired: Api.Scenario = {
  "id" : "first",
  "title" : "First scenario",
  "skill" : "Skill one",
  "xp" : 100,
  "status" : "open",
  "messages" : [ {
    "from" : "Ana",
    "role" : "Manager",
    "text" : "Said to everyone",
    "channel" : "group"
  }, {
    "from" : "Ben",
    "role" : "Developer",
    "text" : "Said in private",
    "channel" : "direct"
  } ],
  "evidence" : [ {
    "type" : "ticket",
    "content" : "Ticket text"
  } ],
  "stepNumber" : 2,
  "stepCount" : 3,
  "currentStep" : null,
  "requiredLessonId" : "first-lesson",
  "revealedHints" : [ {
    "stepId" : "pick",
    "level" : 1,
    "from" : "Ben",
    "text" : "SECRET hint pick 1",
    "cost" : 10
  } ]
}

export const lesson: Api.Lesson = {
  "id" : "first-lesson",
  "module" : "module-one",
  "title" : "First lesson",
  "markdown" : "# First lesson\n",
  "quickCheck" : [ {
    "id" : "q1",
    "question" : "Pick B",
    "choices" : [ "A", "B" ]
  }, {
    "id" : "q2",
    "question" : "Pick A",
    "choices" : [ "A", "B" ]
  } ],
  "passed" : false
}

export const quizFailed: Api.QuizResult = {
  "passed" : false,
  "wrongQuestionIds" : [ "q1", "q2" ]
}

export const quizPassed: Api.QuizResult = {
  "passed" : true,
  "wrongQuestionIds" : [ ],
  "explanations" : {
    "q1" : "SECRET explanation q1",
    "q2" : "SECRET explanation q2"
  }
}

export const lessons: Api.LessonModule[] = [ {
  "module" : "module-one",
  "lessons" : [ {
    "id" : "first-lesson",
    "title" : "First lesson",
    "goal" : "Goal one.",
    "passed" : true
  } ]
}, {
  "module" : "module-two",
  "lessons" : [ {
    "id" : "second-lesson",
    "title" : "Second lesson",
    "goal" : "Goal two.",
    "passed" : false
  } ]
} ]

export const spotBugStep: Api.Scenario = {
  "id" : "first",
  "title" : "First scenario",
  "skill" : "Skill one",
  "xp" : 100,
  "status" : "open",
  "messages" : [ {
    "from" : "Ana",
    "role" : "Manager",
    "text" : "Said to everyone",
    "channel" : "group"
  }, {
    "from" : "Ben",
    "role" : "Developer",
    "text" : "Said in private",
    "channel" : "direct"
  } ],
  "evidence" : [ {
    "type" : "ticket",
    "content" : "Ticket text"
  } ],
  "stepNumber" : 2,
  "stepCount" : 3,
  "currentStep" : {
    "id" : "spot",
    "type" : "spot_bug",
    "question" : "Find line two",
    "lines" : [ "one", "two", "three" ],
    "nextHint" : {
      "level" : 1,
      "from" : "Ana",
      "cost" : 10
    },
    "suggestHint" : false
  },
  "requiredLessonId" : null,
  "revealedHints" : [ {
    "stepId" : "pick",
    "level" : 1,
    "from" : "Ben",
    "text" : "SECRET hint pick 1",
    "cost" : 10
  } ]
}

export const orderStep: Api.Scenario = {
  "id" : "first",
  "title" : "First scenario",
  "skill" : "Skill one",
  "xp" : 100,
  "status" : "open",
  "messages" : [ {
    "from" : "Ana",
    "role" : "Manager",
    "text" : "Said to everyone",
    "channel" : "group"
  }, {
    "from" : "Ben",
    "role" : "Developer",
    "text" : "Said in private",
    "channel" : "direct"
  } ],
  "evidence" : [ {
    "type" : "ticket",
    "content" : "Ticket text"
  } ],
  "stepNumber" : 3,
  "stepCount" : 3,
  "currentStep" : {
    "id" : "sort",
    "type" : "order_steps",
    "question" : "Sort these",
    "items" : [ {
      "id" : "w",
      "text" : "Read the log"
    }, {
      "id" : "x",
      "text" : "Find the cause"
    }, {
      "id" : "y",
      "text" : "Write a test"
    }, {
      "id" : "z",
      "text" : "Fix it"
    } ],
    "nextHint" : null,
    "suggestHint" : false
  },
  "requiredLessonId" : null,
  "revealedHints" : [ {
    "stepId" : "pick",
    "level" : 1,
    "from" : "Ben",
    "text" : "SECRET hint pick 1",
    "cost" : 10
  } ]
}

export const lastAnswer: Api.AnswerResult = {
  "correct" : true,
  "feedback" : "SECRET feedback sort right",
  "xpEarned" : 90,
  "nextStepId" : null
}

export const finished: Api.Scenario = {
  "id" : "first",
  "title" : "First scenario",
  "skill" : "Skill one",
  "xp" : 100,
  "status" : "done",
  "messages" : [ {
    "from" : "Ana",
    "role" : "Manager",
    "text" : "Said to everyone",
    "channel" : "group"
  }, {
    "from" : "Ben",
    "role" : "Developer",
    "text" : "Said in private",
    "channel" : "direct"
  } ],
  "evidence" : [ {
    "type" : "ticket",
    "content" : "Ticket text"
  } ],
  "stepNumber" : 1,
  "stepCount" : 3,
  "currentStep" : {
    "id" : "pick",
    "type" : "choice",
    "question" : "Pick the right one",
    "choices" : [ {
      "id" : "a",
      "text" : "Wrong"
    }, {
      "id" : "b",
      "text" : "Right"
    } ],
    "nextHint" : {
      "level" : 2,
      "from" : "Ben",
      "cost" : 0
    },
    "suggestHint" : false
  },
  "requiredLessonId" : null,
  "revealedHints" : [ {
    "stepId" : "pick",
    "level" : 1,
    "from" : "Ben",
    "text" : "SECRET hint pick 1",
    "cost" : 10
  } ]
}

export const progress: Api.Progress = {
  "totalXp" : 90,
  "level" : 1,
  "completedScenarios" : [ {
    "id" : "first",
    "title" : "First scenario",
    "xpEarned" : 90,
    "completedAt" : "2026-01-01T00:00:00Z"
  } ],
  "skills" : [ "Skill one" ]
}
