// src/screens/AlertsScreen.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

const AlertsScreen = ({ navigation }) => {
  const { activeBranch } = useAuth();
  const { showToast } = useApp();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { fetchAlerts(); }, []);

  const fetchAlerts = async () => {
    try {
      const res = await inventoryService.getAlerts(activeBranch?.id);
      setAlerts(res.data?.data || res.data || []);
    } catch {
      showToast('Error al cargar alertas', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const markRead = async (id) => {
    try {
      await inventoryService.markAlertRead(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      showToast('Alerta marcada como leída', 'success');
    } catch {
      showToast('Error al marcar alerta', 'error');
    }
  };

  const renderAlert = ({ item }) => {
    const hasStock = item.current_stock !== undefined && item.current_stock !== null;
    const isLow = !hasStock || item.current_stock <= item.min_stock;
    return (
      <View style={styles.alertCard}>
        <View style={[styles.alertIcon, { backgroundColor: `${isLow ? COLORS.danger : COLORS.warning}22` }]}>
          <Ionicons name="warning-outline" size={22} color={isLow ? COLORS.danger : COLORS.warning} />
        </View>
        <TouchableOpacity
          style={styles.alertContent}
          onPress={() => item.product_id && navigation.navigate('ProductDetail', { productId: item.product_id })}
        >
          <Text style={styles.alertProduct}>{item.product_name}</Text>
          {hasStock ? (
            <Text style={styles.alertStock}>
              Stock: <Text style={{ color: isLow ? COLORS.danger : COLORS.warning, fontWeight: '700' }}>{item.current_stock}</Text>
              {' '}/ Mínimo: {item.min_stock}
            </Text>
          ) : (
            <Text style={styles.alertStock}>{item.message}</Text>
          )}
          {item.location && (
            <Text style={styles.alertLocation}>
              <Ionicons name="location-outline" size={11} /> Pasillo {item.location.aisle} · Anaquel {item.location.shelf}
            </Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.markBtn} onPress={() => markRead(item.id)}>
          <Ionicons name="checkmark-done-outline" size={20} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderAlert}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAlerts(); }} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="checkmark-circle-outline" size={64} color={COLORS.success} />
              <Text style={styles.emptyTitle}>¡Todo en orden!</Text>
              <Text style={styles.emptyText}>No hay alertas de stock bajo</Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: SIZES.sm, paddingTop: SIZES.xxl },
  list: { padding: SIZES.lg, gap: SIZES.sm },
  alertCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: SIZES.radiusMd,
    padding: SIZES.md, borderWidth: 1, borderColor: COLORS.border, gap: SIZES.sm,
  },
  alertIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  alertContent: { flex: 1 },
  alertProduct: { color: COLORS.textPrimary, fontWeight: '700', fontSize: SIZES.fontMd },
  alertStock: { color: COLORS.textSecondary, fontSize: SIZES.fontSm, marginTop: 2 },
  alertLocation: { color: COLORS.textMuted, fontSize: SIZES.fontXs, marginTop: 2 },
  markBtn: { padding: SIZES.sm },
  emptyTitle: { fontSize: SIZES.fontXl, fontWeight: '700', color: COLORS.textPrimary, marginTop: SIZES.md },
  emptyText: { color: COLORS.textMuted, fontSize: SIZES.fontSm },
});

export default AlertsScreen;
