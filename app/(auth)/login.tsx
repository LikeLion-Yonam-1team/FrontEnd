import React, { useState } from "react";
import { Link, router } from "expo-router";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { useThemeMode } from "../../context/ThemeContext";
import { ApiRequestError } from "../../lib/api";
import { CONTENT_MAX_WIDTH, useBreakpoint } from "../../lib/responsive";
import { getColors, radius, spacing } from "../../lib/theme";
import { ErrorView, FieldError } from "../../components/StateViews";

export default function LoginScreen() {
  const { login } = useAuth();
  const { mode } = useThemeMode();
  const c = getColors(mode);
  const { isTabletUp } = useBreakpoint();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace("/(main)/projects");
    } catch (err) {
      if (err instanceof ApiRequestError && err.fields) {
        setFieldErrors(err.fields);
      } else if (err instanceof ApiRequestError) {
        setFormError(err.message);
      } else {
        setFormError("로그인 중 문제가 발생했어요. 잠시 후 다시 시도해주세요.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View
          style={[
            styles.card,
            isTabletUp && { maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center", width: "100%" },
          ]}
        >
          <Text style={[styles.title, { color: c.text }]}>다시 만나서 반가워요</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            이메일과 비밀번호를 입력해주세요
          </Text>

          {formError ? <ErrorView message={formError} onRetry={handleSubmit} /> : null}

          <View style={styles.field}>
            <Text style={[styles.label, { color: c.text }]}>이메일</Text>
            <TextInput
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.surface }]}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
              placeholderTextColor={c.textMuted}
            />
            <FieldError message={fieldErrors.email} />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: c.text }]}>비밀번호</Text>
            <TextInput
              style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.surface }]}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="비밀번호 입력"
              placeholderTextColor={c.textMuted}
            />
            <FieldError message={fieldErrors.password} />
          </View>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: c.coral, opacity: submitting ? 0.7 : 1 }]}
            onPress={handleSubmit}
            disabled={submitting}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>{submitting ? "로그인 중..." : "로그인"}</Text>
          </TouchableOpacity>

          <Link href="/(auth)/signup" style={styles.link}>
            <Text style={{ color: c.deepBlue }}>계정이 없으신가요? 회원가입</Text>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: "center", padding: spacing.lg },
  card: { gap: spacing.sm },
  title: { fontSize: 24, fontWeight: "700" },
  subtitle: { fontSize: 14, marginBottom: spacing.md },
  field: { marginBottom: spacing.sm },
  label: { fontSize: 13, fontWeight: "600", marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    minHeight: 44,
    fontSize: 15,
  },
  button: {
    borderRadius: radius.lg,
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 44,
    marginTop: spacing.sm,
  },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  link: { marginTop: spacing.md, alignSelf: "center", minHeight: 44, justifyContent: "center" },
});
