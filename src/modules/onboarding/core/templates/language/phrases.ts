import type { TranslationCards } from './translation-doc';

export const PHRASES: TranslationCards = {
  intro: {
    en: 'Short phrases that keep a conversation alive when your Spanish runs out. Say each one out loud before you open it.',
    ru: 'Короткие фразы, которые спасают разговор, когда испанского не хватает. Произнеси каждую вслух, прежде чем открыть.',
  },
  sections: [
    {
      heading: { en: 'When you get lost', ru: 'Когда потерял нить' },
      cards: [
        [
          '¿Puedes repetir, por favor?',
          'Can you say that again, please?',
          'Можешь повторить, пожалуйста?',
        ],
        [
          'Más despacio, por favor.',
          'Slower, please.',
          'Помедленнее, пожалуйста.',
        ],
        ['No entiendo.', 'I do not understand.', 'Я не понимаю.'],
        [
          '¿Cómo se dice … en español?',
          'How do you say … in Spanish?',
          'Как сказать … по-испански?',
        ],
        ['¿Qué significa …?', 'What does … mean?', 'Что значит …?'],
        ['Un momento…', 'Just a moment…', 'Минутку…'],
      ],
    },
    {
      heading: { en: 'Keeping the talk going', ru: 'Чтобы разговор не затих' },
      cards: [
        ['Pues…', 'Well…', 'Ну…'],
        ['Claro.', 'Of course.', 'Конечно.'],
        ['Estoy de acuerdo.', 'I agree.', 'Согласен.'],
        ['No estoy seguro.', 'I am not sure.', 'Не уверен.'],
        ['Creo que…', 'I think that…', 'Думаю, что…'],
        ['En mi opinión…', 'In my opinion…', 'По-моему…'],
        ['¿Y tú?', 'And you?', 'А ты?'],
        ['¡Qué interesante!', 'How interesting!', 'Как интересно!'],
      ],
    },
    {
      heading: { en: 'Meeting someone', ru: 'Знакомство' },
      cards: [
        ['Me llamo…', 'My name is…', 'Меня зовут…'],
        ['Encantado. / Encantada.', 'Nice to meet you.', 'Очень приятно.'],
        ['¿De dónde eres?', 'Where are you from?', 'Откуда ты?'],
        ['¿A qué te dedicas?', 'What do you do?', 'Чем ты занимаешься?'],
      ],
    },
  ],
};
