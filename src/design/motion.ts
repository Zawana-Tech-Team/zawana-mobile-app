import { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';

// Short, subtle motion shared by page content and booking steps.
export const pageEntrance = FadeInDown.duration(280)
  .withInitialValues({ opacity: 0, translateY: 12 })
  .easing(Easing.out(Easing.cubic))
  .reduceMotion(ReduceMotion.System);

export const tabMotion = {
  duration: 320,
  easing: Easing.bezier(.22, 1, .36, 1),
  reduceMotion: ReduceMotion.System,
};

// Smaller travel than booking steps; starts with the native crossfade.
export const tabPageEntrance = FadeInDown.duration(tabMotion.duration)
  .withInitialValues({ opacity: .75, translateY: 6 })
  .easing(tabMotion.easing)
  .reduceMotion(ReduceMotion.System);
