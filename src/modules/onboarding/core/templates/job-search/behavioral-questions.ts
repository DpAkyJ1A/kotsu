import { card, doc } from '../markdown';

export const BEHAVIORAL_QUESTIONS = doc(
  'The questions almost every interview has, with sample answers in the STAR shape: Situation, Task, Action, Result. Rewrite the answers with your own stories, then practise saying them out loud.',
  '## About you',
  card(
    'Tell me about yourself.',
    'Two minutes: now, before, next. "I\'m a full-stack developer with four years of experience, mostly React and Node. In my last role I rebuilt the checkout of an online shop and cut its load time in half. Now I want a product team where I can own features end to end, and that\'s what drew me to this role."',
  ),
  card(
    'Why do you want to work here?',
    "Link something specific about them to something true about you. \"I've used your app for a year, and the way it handles offline mode is what I'd like to work on. My last two projects were about sync, so I'd bring that experience.\"",
  ),
  card(
    'Why are you leaving your current job?',
    'Look forward, never complain. "I\'ve learned a lot there, and I\'ve reached the point where I want bigger problems and a product I care about."',
  ),
  card(
    'What is your biggest weakness?',
    'A real one that does not sink the job, and what you do about it. "I used to say yes to everything and then rush. Now I write down what each task really takes before I agree to a date."',
  ),
  card(
    'Where do you see yourself in five years?',
    '"Leading a part of the product: owning it from the idea to the numbers after release, and helping newer developers grow."',
  ),
  '## Stories',
  card(
    'Tell me about the hardest bug you have fixed.',
    '**S:** users were logged out at random. **T:** find it, with no clear way to reproduce it. **A:** I added logging around the session and saw two tabs refreshing the token at the same moment. I made the refresh happen once, with a lock. **R:** the complaints stopped, and a test now covers two tabs.',
  ),
  card(
    'Tell me about a conflict with a teammate.',
    '**S:** a colleague and I disagreed on how to store drafts. **T:** decide before the sprint ended. **A:** we wrote down the trade-offs side by side and built a one-day spike of the riskier option. **R:** the numbers settled it, and we kept that habit for later disagreements.',
  ),
  card(
    'Tell me about a time you failed.',
    '**S:** I shipped a feature without testing it on slow phones. **T:** it froze for a third of users. **A:** I rolled it back the same day, fixed it and added a performance budget to CI. **R:** nothing like it has shipped since.',
  ),
  card(
    'Tell me about a project you are proud of.',
    'Pick one where your part is clear. Say the problem, what you did yourself, the hardest decision and a result with a number.',
  ),
  card(
    'Tell me about a time you had to learn something fast.',
    "**S:** we had two weeks to add payments, and nobody on the team had done it. **T:** I took it on. **A:** I read the provider's docs, built a small test shop first and asked their support the tricky questions early. **R:** it shipped on time, and I wrote the team a short guide.",
  ),
  card(
    'How do you handle a tight deadline?',
    '"I split what must ship from what can wait, tell people early what will and won\'t make it, and cut scope rather than quality."',
  ),
  card(
    'How do you take feedback?',
    '"I ask for an example, thank them, and try the change on the next piece of work. Then I ask whether it helped."',
  ),
  '## Their side',
  card(
    'What are your salary expectations?',
    'Give a range you have researched. "For this role and this market I\'m looking at X to Y, depending on the whole package."',
  ),
  card(
    'Do you have any questions for us?',
    'Always yes. "What would success look like in the first three months?" "How does the team review and ship code?" "What is the team\'s biggest challenge right now?"',
  ),
);
