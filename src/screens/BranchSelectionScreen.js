// src/screens/BranchSelectionScreen.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { branchService } from '../services/branchService';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES, SHADOWS } from '../constants/theme';

const BranchSelectionScreen = () => {
  const { selectBranch, logout } = useAuth();
  const { showToast } = useApp();

  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selecting, setSelecting] = useState(null);

  useEffect(() => { fetchBranches(); }, []);

  const fetchBranches = async () => {
  try {
    // MODO DEMO - sucursales de prueba
    const demoBranches = [
      { id: 1, name: 'Sucursal Centro', address: 'Av. Juárez 123, Centro', products_count: 48 },
      { id: 2, name: 'Sucursal Norte', address: 'Blvd. Norte 456, Col. Linda Vista', products_count: 32 },
      { id: 3, name: 'Sucursal Sur', address: 'Calle Sur 789, Col. Del Valle', products_count: 61 },
    ];
    setBranches(demoBranches);
  } catch {
    showToast('No se pudieron cargar las sucursales', 'error');
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
};

  const handleSelect = async (branch) => {
    setSelecting(branch.id);
    try {
      await selectBranch(branch);
      // La navegación la maneja RootNavigator (hasBranch === true)
    } catch {
      showToast('Error al seleccionar sucursal', 'error');
    } finally {
      setSelecting(null);
    }
  };

  const renderBranch = ({ item }) => {
    const isSelecting = selecting === item.id;
    return (
      <TouchableOpacity
        style={styles.branchCard}
        onPress={() => handleSelect(item)}
        disabled={!!selecting}
        activeOpacity={0.75}
      >
        <View style={styles.branchIcon}>
          <Ionicons name="business-outline" size={26} color={COLORS.primary} />
        </View>
        <View style={styles.branchInfo}>
          <Text style={styles.branchName}>{item.name}</Text>
          {item.address && (
            <Text style={styles.branchAddress} numberOfLines={1}>
              <Ionicons name="location-outline" size={12} color={COLORS.textMuted} /> {item.address}
            </Text>
          )}
          {item.products_count !== undefined && (
            <Text style={styles.branchMeta}>{item.products_count} productos</Text>
          )}
        </View>
        <View style={styles.arrowWrap}>
          {isSelecting ? (
            <ActivityIndicator color={COLORS.primary} size="small" />
          ) : (
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Seleccionar Sucursal</Text>
          <Text style={styles.subtitle}>¿Desde dónde vas a operar hoy?</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={24} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text style={styles.loadingText}>Cargando sucursales...</Text>
        </View>
      ) : (
        <FlatList
          data={branches}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderBranch}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchBranches(); }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="business-outline" size={52} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No tienes sucursales asignadas</Text>
              <Text style={styles.emptySubtext}>Contacta al administrador</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.md,
    paddingBottom: SIZES.lg,
  },
  title: {
    fontSize: SIZES.fontXl,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: SIZES.fontSm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  logoutBtn: {
    padding: SIZES.sm,
  },
  list: {
    paddingHorizontal: SIZES.lg,
    paddingBottom: SIZES.xl,
    gap: SIZES.sm,
  },
  branchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  branchIcon: {
    width: 52,
    height: 52,
    borderRadius: SIZES.radiusMd,
    backgroundColor: `${COLORS.primary}22`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.md,
  },
  branchInfo: { flex: 1 },
  branchName: {
    fontSize: SIZES.fontLg,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  branchAddress: {
    fontSize: SIZES.fontSm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  branchMeta: {
    fontSize: SIZES.fontXs,
    color: COLORS.primary,
    marginTop: 4,
    fontWeight: '600',
  },
  arrowWrap: { paddingLeft: SIZES.sm },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: SIZES.sm,
    paddingTop: SIZES.xxl,
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: SIZES.md,
  },
  emptyText: {
    color: COLORS.textPrimary,
    fontSize: SIZES.fontLg,
    fontWeight: '600',
    marginTop: SIZES.md,
  },
  emptySubtext: {
    color: COLORS.textMuted,
    fontSize: SIZES.fontSm,
  },
});

export default BranchSelectionScreen;
