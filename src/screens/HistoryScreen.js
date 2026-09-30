// src/screens/HistoryScreen.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES } from '../constants/theme';

const HistoryScreen = ({ route }) => {
  const { productId } = route.params || {};
  const { activeBranch } = useAuth();
  const { showToast } = useApp();
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { fetchHistory(); }, []);

  const fetchHistory = async () => {
    try {
      const res = await inventoryService.getMovementHistory(
        activeBranch?.id,
        productId ? { product_id: productId } : {}
      );
      setMovements(res.data?.data || res.data || []);
    } catch {
      showToast('Error al cargar historial', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const renderMovement = ({ item }) => {
    const isEntrada = item.type === 'entrada';
    return (
      <View style={styles.movCard}>
        <View style={[styles.movIcon, { backgroundColor: `${isEntrada ? COLORS.success : COLORS.danger}22` }]}>
          <Ionicons
            name={isEntrada ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'}
            size={22}
            color={isEntrada ? COLORS.success : COLORS.danger}
          />
        </View>
        <View style={styles.movInfo}>
          <Text style={styles.movProduct}>{item.product_name}</Text>
          <Text style={styles.movMeta}>
            {item.user_name && `${item.user_name} · `}
            {item.created_at}
          </Text>
          {item.notes && <Text style={styles.movNotes}>{item.notes}</Text>}
        </View>
        <View style={styles.movQty}>
          <Text style={[styles.movQtyText, { color: isEntrada ? COLORS.success : COLORS.danger }]}>
            {isEntrada ? '+' : '-'}{item.quantity}
          </Text>
          <Text style={styles.movQtyLabel}>uds</Text>
        </View>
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
          data={movements}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderMovement}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchHistory(); }}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="time-outline" size={56} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>Sin movimientos registrados</Text>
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
  movCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: SIZES.radiusMd,
    padding: SIZES.md, borderWidth: 1, borderColor: COLORS.border, gap: SIZES.sm,
  },
  movIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  movInfo: { flex: 1 },
  movProduct: { color: COLORS.textPrimary, fontWeight: '600', fontSize: SIZES.fontSm },
  movMeta: { color: COLORS.textMuted, fontSize: SIZES.fontXs, marginTop: 2 },
  movNotes: { color: COLORS.textSecondary, fontSize: SIZES.fontXs, marginTop: 4, fontStyle: 'italic' },
  movQty: { alignItems: 'center' },
  movQtyText: { fontSize: SIZES.fontXl, fontWeight: '900' },
  movQtyLabel: { color: COLORS.textMuted, fontSize: SIZES.fontXs },
  emptyText: { color: COLORS.textMuted, fontSize: SIZES.fontMd, marginTop: SIZES.sm },
});

export default HistoryScreen;
