import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS, SIZES } from '../constants/theme';

const ConsentScreen = () => {
  const { acceptConsents } = useAuth();
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState('');

  const canContinue = acceptPrivacy && acceptTerms;

  const handleContinue = async () => {
    if (!canContinue) {
      setError('Debes aceptar el aviso de privacidad y los términos para continuar.');
      return;
    }

    setError('');
    await acceptConsents();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Ionicons name="shield-checkmark-outline" size={42} color={COLORS.primary} />
          <Text style={styles.title}>Aviso de Privacidad</Text>
          <Text style={styles.subtitle}>
            Antes de iniciar sesión, confirma que leíste y aceptas nuestras políticas.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Aviso de Privacidad y Términos de Uso</Text>
          <Text style={styles.cardText}>
            En cumplimiento de la normativa aplicable en materia de proteccion de datos
            personales, te informamos que la informacion proporcionada en esta aplicacion
            sera tratada de forma confidencial y utilizada exclusivamente para fines
            operativos, de autenticacion y de gestion de inventario dentro de la
            organizacion autorizada.
          </Text>

          <Text style={styles.cardText}>
            El uso de esta plataforma implica que aceptas las medidas de seguridad
            establecidas para el acceso, la consulta y el registro de movimientos de
            mercancia. Asimismo, reconoces que tus acciones dentro del sistema pueden ser
            auditadas con el objetivo de garantizar trazabilidad, control interno y
            cumplimiento de procesos administrativos.
          </Text>

          <Text style={styles.cardText}>
            La empresa responsable del sistema se compromete a no divulgar informacion a
            terceros no autorizados, salvo requerimiento legal expreso o necesidad
            operativa debidamente justificada. Puedes solicitar informacion sobre el
            tratamiento de tus datos a traves de los canales internos definidos por tu
            organizacion.
          </Text>

          <Text style={styles.cardText}>
            Al continuar, declaras que leiste y comprendiste este aviso, y que aceptas los
            terminos y condiciones de uso de la aplicacion Mi-Stock.
          </Text>

          <Pressable
            onPress={() => {
              setAcceptPrivacy((prev) => !prev);
              if (error) setError('');
            }}
            style={styles.checkboxRow}
          >
            <Ionicons
              name={acceptPrivacy ? 'checkbox-outline' : 'square-outline'}
              size={22}
              color={acceptPrivacy ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={styles.checkboxText}>Acepto el aviso de privacidad</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setAcceptTerms((prev) => !prev);
              if (error) setError('');
            }}
            style={styles.checkboxRow}
          >
            <Ionicons
              name={acceptTerms ? 'checkbox-outline' : 'square-outline'}
              size={22}
              color={acceptTerms ? COLORS.primary : COLORS.textMuted}
            />
            <Text style={styles.checkboxText}>Acepto los términos y condiciones</Text>
          </Pressable>

          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <View style={styles.actionRow}>
            <Pressable
              onPress={handleContinue}
              style={({ pressed }) => [
                styles.arrowButton,
                !canContinue && styles.arrowButtonDisabled,
                pressed && canContinue && styles.arrowButtonPressed,
              ]}
            >
              <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SIZES.lg,
    paddingVertical: SIZES.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: SIZES.xl,
    gap: SIZES.sm,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: SIZES.fontXl,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: SIZES.fontSm,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 300,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: SIZES.radiusLg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SIZES.lg,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: SIZES.fontLg,
    fontWeight: '700',
    marginBottom: SIZES.sm,
  },
  cardText: {
    color: COLORS.textSecondary,
    fontSize: SIZES.fontSm,
    lineHeight: 20,
    marginBottom: SIZES.lg,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.sm,
    paddingVertical: SIZES.sm,
  },
  checkboxText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: SIZES.fontSm,
    lineHeight: 20,
  },
  errorText: {
    marginTop: SIZES.sm,
    color: COLORS.danger,
    fontSize: SIZES.fontXs,
  },
  actionRow: {
    marginTop: SIZES.md,
    alignItems: 'flex-end',
  },
  arrowButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowButtonDisabled: {
    opacity: 0.45,
  },
  arrowButtonPressed: {
    transform: [{ scale: 0.96 }],
  },
  button: {
    marginTop: SIZES.md,
  },
});

export default ConsentScreen;
