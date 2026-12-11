(() => {
  'use strict';

  const quiz = document.querySelector('#case-quiz');
  const audio = document.querySelector('.case-player audio');
  const feedback = document.querySelector('#case-feedback');
  const transcript = document.querySelector('.case-transcript');
  if (!quiz || !audio || !feedback || !transcript) return;

  const retry = quiz.querySelector('button[type="reset"]');

  quiz.addEventListener('submit', event => {
    event.preventDefault();
    const answer = new FormData(quiz).get('opening-time');
    if (!answer) return;

    feedback.textContent = answer === 'nine'
      ? '答对了，星期六九点开门。'
      : '正确时间是 9:00。再听一遍，留意 at 后面的 nine。';
    transcript.open = true;
    retry.hidden = false;
  });

  quiz.addEventListener('reset', () => {
    audio.pause();
    audio.currentTime = 0;
    feedback.textContent = '可以重新播放音频，再选一次时间。';
    transcript.open = false;
    retry.hidden = true;
    audio.focus();
  });

  quiz.hidden = false;
})();
