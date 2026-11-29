// title.js — the title screen: the game's name, what it is, and the demo scenes.
// One job: the front door of the game.
export function bindTitle(actions, sound) {
  const overlay = document.getElementById('title-screen');
  const title = {
    show() {
      overlay.classList.remove('hidden');
    },
    hide() {
      overlay.classList.add('hidden');
    },
    visible() {
      return !overlay.classList.contains('hidden');
    },
  };
  for (const button of overlay.querySelectorAll('[data-scene]')) {
    button.addEventListener('click', () => {
      sound.ensure();
      sound.pop();
      title.hide();
      actions.startScene(button.dataset.scene);
    });
  }
  document.getElementById('btn-how').addEventListener('click', () => {
    sound.ensure();
    sound.pop();
    document.getElementById('how-to').classList.toggle('hidden');
  });
  return title;
}
