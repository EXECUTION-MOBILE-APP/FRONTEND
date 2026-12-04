// Header notification bell — opens the Notifications screen and shows an unread dot.
import React, { useState, useCallback } from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import { NotificationsAPI } from '../api/endpoints';
import { colors } from '../theme';

export default function HeaderBell() {
  const navigation = useNavigation();
  const [unread, setUnread] = useState(0);

  const load = useCallback(() => {
    NotificationsAPI.list()
      .then((d) => {
        if (d && typeof d.unread === 'number') { setUnread(d.unread); return; }
        const list = Array.isArray(d) ? d : (d?.items || d?.notifications || []);
        setUnread(list.filter((n) => !n.read).length);
      })
      .catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={styles.btn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
      <Ionicons name="notifications-outline" size={22} color={colors.white} />
      {unread > 0 ? <View style={styles.dot}><View style={styles.dotInner} /></View> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { paddingHorizontal: 12, paddingVertical: 6 },
  dot: { position: 'absolute', top: 2, right: 8 },
  dotInner: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#f87171', borderWidth: 1.5, borderColor: colors.navy },
});
