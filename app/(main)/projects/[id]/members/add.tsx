import React, { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeMode } from "../../../../../context/ThemeContext";
import { api, ApiRequestError } from "../../../../../lib/api";
import { CONTENT_MAX_WIDTH, useBreakpoint } from "../../../../../lib/responsive";
import { getColors, radius, spacing } from "../../../../../lib/theme";
import { ErrorView, FieldError } from "../../../../../components/StateViews";

const ROLE_OPTIONS: { value: "admin" | "member"; label: string }[] = [
  { value: "member", label: "팀원" },
  { value: "admin", label: "관리자" },
];

export default function AddMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { mode } = useThemeMode();
  const c = getColors(mode);
  const { isTabletUp } = useBreakpoint();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      await api.post(`/projects/${id}/members`, {
        name: name.trim(),
        email: email.trim(),
        country: country.trim(),
        role,
      });
      router.back();
    } catch (err) {
      if (err instanceof ApiRequestError && err.fields) {
        setFieldErrors(err.fields);
      } else if (err instanceof ApiRequestError) {
        setFormError(err.message);
      } else {
        setFormError("팀원 추가 중 문제가 발생했어요. 입력값은 남아있어요, 다시 시도해주세요.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const formBody = (
    <View
      style={[
        styles.form,
        isTabletUp && { maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center", width: "100%" },
      ]}
    >
      <Text style={[styles.title, { color: c.text }]}>팀원 추가하기</Text>
      <Text style={[styles.subtitle, { color: c.textMuted }]}>
        이름, 이메일, 국가, 역할을 입력해주세요
      </Text>

      {formError ? <ErrorView message={formError} onRetry={handleSubmit} /> : null}

      <Text style={[styles.label, { color: c.text }]}>이름</Text>
      <TextInput
        style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.surface }]}
        value={name}
        onChangeText={setName}
        placeholder="팀원 이름"
        placeholderTextColor={c.textMuted}
      />
      <FieldError message={fieldErrors.name} />

      <Text style={[styles.label, { color: c.text }]}>이메일</Text>
      <TextInput
        style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.surface }]}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="member@example.com"
        placeholderTextColor={c.textMuted}
      />
      <FieldError message={fieldErrors.email} />

      <Text style={[styles.label, { color: c.text }]}>국가</Text>
      <TextInput
        style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.surface }]}
        value={country}
        onChangeText={setCountry}
        placeholder="예: 베트남, 필리핀"
        placeholderTextColor={c.textMuted}
      />
      <FieldError message={fieldErrors.country} />

      <Text style={[styles.label, { color: c.text }]}>역할</Text>
      <View style={styles.roleRow}>
        {ROLE_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.roleOption,
              {
                borderColor: role === opt.value ? c.deepBlue : c.border,
                backgroundColor: role === opt.value ? c.deepBlue + "18" : c.surface,
              },
            ]}
            onPress={() => setRole(opt.value)}
            accessibilityRole="button"
          >
            <Text style={{ color: role === opt.value ? c.deepBlue : c.textMuted, fontWeight: "600" }}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <FieldError message={fieldErrors.role} />

      {isTabletUp ? (
        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: c.coral, opacity: submitting ? 0.7 : 1 }]}
          onPress={handleSubmit}
          disabled={submitting}
          accessibilityRole="button"
        >
          <Text style={styles.submitText}>{submitting ? "추가하는 중..." : "팀원 추가"}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ padding: spacing.md }} keyboardShouldPersistTaps="handled">
        {formBody}
      </ScrollView>
      {!isTabletUp ? (
        <View
          style={[
            styles.footer,
            { backgroundColor: c.surface, borderTopColor: c.border, paddingBottom: insets.bottom + spacing.sm },
          ]}
        >
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: c.coral, opacity: submitting ? 0.7 : 1 }]}
            onPress={handleSubmit}
            disabled={submitting}
            accessibilityRole="button"
          >
            <Text style={styles.submitText}>{submitting ? "추가하는 중..." : "팀원 추가"}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.xs },
  title: { fontSize: 20, fontWeight: "700" },
  subtitle: { fontSize: 13, marginBottom: spacing.sm },
  label: { fontSize: 13, fontWeight: "600", marginTop: spacing.sm, marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 44,
  },
  roleRow: { flexDirection: "row", gap: spacing.sm },
  roleOption: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  submitButton: {
    borderRadius: radius.lg,
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 44,
    marginTop: spacing.md,
  },
  submitText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  footer: {
    borderTopWidth: 1,
    padding: spacing.md,
  },
});
