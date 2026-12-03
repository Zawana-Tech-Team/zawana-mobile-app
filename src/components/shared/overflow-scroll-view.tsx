import { LocalizedText as Text } from "@/localization/provider";
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet,  View, type ScrollViewProps} from 'react-native';
import { brand } from '@/design/tokens';

/** Keeps the scroll affordance visible above a fixed action footer. */
export function OverflowScrollView({ children, ...props }: ScrollViewProps) {
  const scroll = useRef<ScrollView>(null);
  const metrics = useRef({ height: 0, content: 0, offset: 0 });
  const [hasMore, setHasMore] = useState(false);
  const update = () => {
    const { height, content, offset } = metrics.current;
    setHasMore(content - height - offset > 12);
  };
  return <View style={s.root}>
    <ScrollView {...props} ref={scroll} showsVerticalScrollIndicator scrollEventThrottle={32}
      onLayout={event => { metrics.current.height = event.nativeEvent.layout.height; update(); }}
      onContentSizeChange={(_, height) => { metrics.current.content = height; update(); }}
      onScroll={event => { metrics.current.offset = event.nativeEvent.contentOffset.y; update(); }}>
      {children}
    </ScrollView>
    {hasMore ? <Pressable accessibilityRole="button" accessibilityLabel="Scroll down to see more options" testID="booking-scroll-more"
      onPress={() => scroll.current?.scrollTo({ y: metrics.current.offset + metrics.current.height * .65, animated: true })} style={s.hint}>
      <Text style={s.label}>More below ↓</Text>
    </Pressable> : null}
  </View>;
}
const s = StyleSheet.create({
  root: { flex: 1, minHeight: 0 },
  hint: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderColor: brand.border, backgroundColor: brand.page },
  label: { fontSize: 12, fontWeight: '600', color: brand.accent },
});
