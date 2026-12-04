// Copy for the homepage (the landing page linked from Instagram).
//
// Anything beginning with "TODO" is a placeholder for Robert's own words and
// renders as a dashed box on the page. Do not publish while any TODO remains.
// The page is also marked noindex until it is finished.
//
// Each section has a `visible` flag. Set it to false to hide that section
// (dev and production alike) without deleting its copy; flip it back to true
// to bring it back. Section numbers ("01", "02") are assigned automatically
// from the sections that are visible.

export const SUBSTACK_URL = 'https://askesisproject.substack.com/subscribe';

export const hero = {
  eyebrow: 'ἄσκησις · áskēsis · to exercise',
  heading: 'Discipline built through a physical philosophy.',
  sub: 'The Askesis Project is a free newsletter that follows how I\'m learning discipline and making myself in my own image. This is done through self-questioning, meditation, and a physical philosophy.',
  cta: 'Subscribe',
};

export const recognition = {
  visible: false,
  index: '01',
  label: 'Sound familiar',
  lines: [
    'TODO: a line in the stuck person\'s own voice.',
    'TODO: another line.',
    'TODO: a third, if it needs one.',
  ],
};

export const method = {
  visible: false,
  index: '02',
  label: 'The loop',
  intro: 'Being able to notice when a feeling arises allows the player to take action and learn to take actions that change your thoughts for the better.',
  steps: [
    { label: 'Feeling', note: 'A response to stimuli' },
    { label: 'Thought', note: 'A habitual tic in response to a feeling' },
    { label: 'Action', note: 'A rote movement or behavior in response to a thought' },
  ],
};

export const story: {
  visible: boolean;
  index: string;
  label?: string;
  body: string;
  bridge?: string;
  after?: string;
} = {
  visible: true,
  index: '03',
  label: 'From Punishment to Joy and Exploration',
  body: `I used to have what I can only describe as a "Catholic" relationship with physical effort. For years hard workouts were a form of punishment designed to
  make up for my lack of discipline, financial, personal, and spiritual. My outlook was built on the idea that I was a terrible person and I held 
  out the hope that I would find self love and personal validation through hard work. I would get fit, but it wouldn't last and I would eventually burn out, find something new
  and start the cycle over again. 
  
  It wasn't until the summer of 2025 that my mind started to shift. My body was breaking down, old folks were confusing me for one of them and I was in a constant state of 
  near disaster. I decided to start again, but instead of using the the work to punsish myself, I started using it to build a new self. Then, with the help of a good coach, I started
  to connect physical effort to mental and emotional states; I finally started to understand how I could use effort to improve both my mental and physical state. Effort went from a form of punishment, to an expression of joy and exploration.
  
  The Askesis Project is my document of that continuing transformation. I hope that others can relate to what I've learned and what I'm doing 
  and learn to change their own lives.`,
 
};

export const closing = {
  // Hides the closing note only. The Subscribe button after the story
  // always renders.
  visible: false,
  note: 'TODO: one line before the button.',
  cta: 'Subscribe',
};
