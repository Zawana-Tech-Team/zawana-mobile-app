import { LocalizedText as Text, useLanguage } from "@/localization/provider";
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { brand } from '@/design/tokens';
export function Segments({ options, value, onChange, label }: { options: { value: string; label: string }[]; value: string; onChange: (value: string) => void; label: string }) {
 const { t } = useLanguage();
 return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.segments} accessibilityRole="tablist" accessibilityLabel={t(label)}>{options.map(o=><Pressable key={o.value} accessibilityRole="tab" accessibilityState={{selected:value===o.value}} aria-selected={value===o.value} onPress={()=>onChange(o.value)} style={[s.tab,value===o.value&&s.active]}><Text style={[s.label,value===o.value&&{color:'#FFFFFF'}]}>{o.label}</Text></Pressable>)}</ScrollView>;
}
export function Metrics({ items }: { items: { label: string; value: string }[] }) { return <View style={s.metrics}>{items.map(i=><View key={i.label} style={s.metric}><Text style={s.number}>{i.value}</Text><Text style={s.caption}>{i.label}</Text></View>)}</View>; }
const s=StyleSheet.create({segments:{gap:5,padding:4,backgroundColor:'#EEF0F7',borderRadius:15,flexGrow:1},tab:{minHeight:44,paddingHorizontal:15,alignItems:'center',justifyContent:'center',borderRadius:11,flexGrow:1},active:{backgroundColor:brand.navy},label:{fontSize:12,fontWeight:'600',color:brand.muted},metrics:{flexDirection:'row',gap:9},metric:{flex:1,borderRadius:17,padding:14,backgroundColor:'#F1F3FA',gap:4},number:{color:brand.navy,fontSize:23,fontWeight:'700',fontVariant:['tabular-nums']},caption:{color:brand.muted,fontSize:10,lineHeight:15}});
