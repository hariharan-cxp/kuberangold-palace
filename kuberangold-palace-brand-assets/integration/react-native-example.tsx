import { Image } from 'react-native';
// Copy logos/ and mobile/ beneath a brand-assets/ directory in the app project.
export function ShortLogo() {
  return <Image source={require('../brand-assets/mobile/expo/in-app-symbol-transparent.png')} accessibilityLabel="Kuberangold Palace" style={{ width: 64, height: 40 }} resizeMode="contain" />;
}
export function FullLogo() {
  return <Image source={require('../brand-assets/mobile/expo/in-app-full-transparent.png')} accessibilityLabel="Kuberangold Palace" style={{ width: 240, height: 50 }} resizeMode="contain" />;
}
