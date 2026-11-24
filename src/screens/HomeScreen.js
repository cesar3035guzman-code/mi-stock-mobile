// src/screens/HomeScreen.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { inventoryService } from '../services/inventoryService';
import { COLORS, SIZES, SHADOWS } from '../constants/theme';

const ACTIONS = [
  { key: 'scan', label: 'Escanear', icon: 'barcode-outline', screen: 'ScanProduct', color: COLORS.primary },
  { key: 'entry', label: 'Entrada', icon: 'arrow-down-circle-outline', screen: 'RegisterMovement', params: { type: 'entrada' }, color: COLORS.success },
  { key: 'exit', label: 'Salida', icon: 'arrow-up-circle-outline', screen: 'RegisterMovement', params: { type: 'salida' }, color: COLORS.danger },
  { key: 'history', label: 'Historial', icon: 'time-outline', screen: 'History', color: COLORS.info },
];

const HomeScreen = ({ navigation }) => {
  const { user, activeBranch, logout, changeBranch, watchStatus, syncWatch } = useAuth();
  const [syncingWatch, setSyncingWatch] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { fetchAlerts(); }, [activeBranch]);

  const fetchAlerts = async () => {
    if (!activeBranch?.id) return;
    try {
      const res = await inventoryService.getAlerts(activeBranch.id);
      setAlerts(res.data?.data || res.data || []);
    } catch {
      // silencioso
    } finally {
      setRefreshing(false);
    }
  };

  const handleSyncWatch = async () => {
    setSyncingWatch(true);
    await syncWatch();
    setSyncingWatch(false);
  };

  const watchConnected = watchStatus.nodes.length > 0;
  const watchLabel = watchStatus.error
    ? watchStatus.error
    : watchConnected
      ? `${watchStatus.nodes.map((n) => n.displayName).join(', ')} · sesión enviada`
      : watchStatus.synced
        ? 'Sesión lista; el reloj la recibirá al conectarse'
        : 'Sin sincronizar';

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Buenos días' : hour < 18 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAlerts(); }} tintColor={COLORS.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.userName}>{user?.name || 'Operario'}</Text>
          </View>
          <View style={styles.headerActions}>
          <TouchableOpacity style={styles.alertBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.alertBtn} onPress={() => navigation.navigate('Alerts')}>
            <Ionicons name="notifications-outline" size={24} color={COLORS.textPrimary} />
            {alerts.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{alerts.length > 9 ? '9+' : alerts.length}</Text>
              </View>
            )}
          </TouchableOpacity>
          </View>
        </View>

        {/* Sucursal activa */}
        <View style={styles.branchBanner}>
          <Ionicons name="business-outline" size={18} color={COLORS.primary} />
          <Text style={styles.branchText}>{activeBranch?.name || 'Sin sucursal'}</Text>
          <TouchableOpacity onPress={changeBranch}>
            <Text style={styles.changeBranch}>Cambiar</Text>
          </TouchableOpacity>
        </View>

        {/* Smartwatch */}
        <View style={styles.branchBanner}>
          <Ionicons
            name="watch-outline"
            size={18}
            color={watchConnected ? COLORS.success : watchStatus.error ? COLORS.warning : COLORS.textMuted}
          />
          <Text style={styles.branchText} numberOfLines={2}>Reloj: {watchLabel}</Text>
          <TouchableOpacity onPress={handleSyncWatch} disabled={syncingWatch}>
            <Text style={styles.changeBranch}>{syncingWatch ? '...' : 'Sincronizar'}</Text>
          </TouchableOpacity>
        </View>

        {/* Acciones rápidas */}
        <Text style={styles.sectionTitle}>Acciones rápidas</Text>
        <View style={styles.actionsGrid}>
          {ACTIONS.map((action) => (
            <TouchableOpacity
              key={action.key}
              style={styles.actionCard}
              onPress={() => navigation.navigate(action.screen, action.params)}
              activeOpacity={0.75}
            >
              <View style={[styles.actionIcon, { backgroundColor: `${action.color}22` }]}>
                <Ionicons name={action.icon} size={28} color={action.color} />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Alertas recientes */}
        {alerts.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Stock bajo</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Alerts')}>
                <Text style={styles.seeAll}>Ver todo</Text>
              </TouchableOpacity>
            </View>
            {alerts.slice(0, 3).map((alert) => (
              <View key={alert.id} style={styles.alertCard}>
                <Ionicons name="warning-outline" size={20} color={COLORS.warning} />
                <View style={styles.alertInfo}>
                  <Text style={styles.alertProduct}>{alert.product_name}</Text>
                  <Text style={styles.alertDetail}>
                    {alert.current_stock !== undefined && alert.current_stock !== null
                      ? `Stock: ${alert.current_stock} / Mínimo: ${alert.min_stock}`
                      : alert.message}
                  </Text>
                </View>
              </View>
            ))}
          </>
        )}

        <View style={{ height: SIZES.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.md,
    paddingBottom: SIZES.sm,
  },
  headerActions: { flexDirection: 'row', gap: SIZES.sm },
  greeting: { fontSize: SIZES.fontSm, color: COLORS.textMuted },
  userName: { fontSize: SIZES.fontXl, fontWeight: '800', color: COLORS.textPrimary },
  alertBtn: {
    width: 44, height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badge: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: COLORS.danger,
    borderRadius: 8, minWidth: 16, height: 16,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 2,
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  branchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: SIZES.lg,
    marginTop: SIZES.md,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.sm + 2,
    paddingHorizontal: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SIZES.sm,
  },
  branchText: { flex: 1, color: COLORS.textSecondary, fontSize: SIZES.fontSm, fontWeight: '600' },
  changeBranch: { color: COLORS.primary, fontSize: SIZES.fontSm, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
    marginTop: SIZES.lg,
    marginBottom: SIZES.sm,
  },
  sectionTitle: {
    fontSize: SIZES.fontLg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    paddingHorizontal: SIZES.lg,
    marginTop: SIZES.lg,
    marginBottom: SIZES.sm,
  },
  seeAll: { color: COLORS.primary, fontSize: SIZES.fontSm, fontWeight: '600' },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SIZES.lg,
    gap: SIZES.sm,
  },
  actionCard: {
    width: '47%',
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  actionIcon: {
    width: 56, height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.sm,
  },
  actionLabel: { color: COLORS.textPrimary, fontSize: SIZES.fontSm, fontWeight: '600' },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${COLORS.warning}11`,
    marginHorizontal: SIZES.lg,
    marginBottom: SIZES.sm,
    borderRadius: SIZES.radiusMd,
    padding: SIZES.md,
    borderWidth: 1,
    borderColor: `${COLORS.warning}33`,
    gap: SIZES.sm,
  },
  alertInfo: { flex: 1 },
  alertProduct: { color: COLORS.textPrimary, fontWeight: '600', fontSize: SIZES.fontSm },
  alertDetail: { color: COLORS.textMuted, fontSize: SIZES.fontXs, marginTop: 2 },
});

export default HomeScreen;
