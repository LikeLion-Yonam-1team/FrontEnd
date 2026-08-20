import React, { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeMode } from "../../../context/ThemeContext";
import { api, ApiRequestError } from "../../../lib/api";
import { CONTENT_MAX_WIDTH, useBreakpoint } from "../../../lib/responsive";
import { getColors, radius, spacing } from "../../../lib/theme";
import { ErrorView, FieldError, LoadingView, SuccessBanner } from "../../../components/StateViews";

interface PreferenceData {
  preferredStart: string; // "HH:mm"
  preferredEnd: string;
  avoidStart: string;
  avoidEnd: string;
  lunchStart: string;
  lunchEnd: string;
  canJoinNightMeetings: boolean;
  updatedAt: string;
}

export default function PreferencesScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const { mode } = useThemeMode();
  const c = getColors(mode);
  const { isTabletUp } = useBreakpoint();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [conflict, setConflict] = useState(false);

  const [preferredStart, setPreferredStart] = useState("09:00");
  const [preferredEnd, setPreferredEnd] = useState("18:00");
  const [avoidStart, setAvoidStart] = useState("");
  const [avoidEnd, setAvoidEnd] = useState("");
  const [lunchStart, setLunchStart] = useState("12:00");
  const [lunchEnd, setLunchEnd] = useState("13:00");
  const [canJoinNightMeetings, setCanJoinNightMeetings] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await api.get<PreferenceData>(`/preferences/${projectId}`);
      setPreferredStart(res.preferredStart);
      setPreferredEnd(res.preferredEnd);
      setAvoidStart(res.avoidStart || "");
      setAvoidEnd(res.avoidEnd || "");
      setLunchStart(res.lunchStart);
      setLunchEnd(res.lunchEnd);
      setCanJoinNightMeetings(res.canJoinNightMeetings);
      setUpdatedAt(res.updatedAt);
    } catch (err) {
      // 아직 선호가 없는 최초 진입은 기본값으로 시작 (404는 에러로 보지 않음)
      if (err instanceof ApiRequestError && err.status !== 404) {
        setLoadError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave() {
    setFieldErrors({});
    setSaveSuccess(false);
    setConflict(false);
    setSaving(true);
    try {
      const res = await api.put<PreferenceData>(`/preferences/${projectId}`, {
        preferredStart,
        preferredEnd,
        avoidStart: avoidStart || null,
        avoidEnd: avoidEnd || null,
        lunchStart,
        lunchEnd,
        canJoinNightMeetings,
        updatedAt,
      });
      setUpdatedAt(res.updatedAt);
      setSaveSuccess(true);
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === "CONFLICT") {
        setConflict(true);
      } else if (err instanceof ApiRequestError && err.fields) {
        setFieldErrors(err.fields);
      } else if (err instanceof ApiRequestError) {
        setFieldErrors({ preferredStart: err.message });
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingView label="근무 선호 설정을 불러오는 중이에요..." />;
  if (loadError) return <ErrorView message={loadError} onRetry={load} />;

  const formBody = (
    <View
      style={[
        styles.form,
        isTabletUp && { maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center", width: "100%" },
      ]}
    >
      <Text style={[styles.title, { color: c.text }]}>내 근무 선호 설정</Text>
      <Text style={[styles.subtitle, { color: c.textMuted }]}>
        이 프로젝트에서 본인의 근무 선호만 수정할 수 있어요
      </Text>

      {conflict ? (
        <ErrorView message="다른 곳에서 먼저 수정됐어요. 최신 데이터를 확인해주세요." onRetry={load} />
      ) : null}
      {saveSuccess ? <SuccessBanner message="근무 선호가 저장됐어요." /> : null}

      <Text style={[styles.sectionLabel, { color: c.text }]}>선호 회의 시간</Text>
      <View style={styles.row}>
        <TimeField label="시작" value={preferredStart} onChange={setPreferredStart} c={c} />
        <TimeField label="종료" value={preferredEnd} onChange={setPreferredEnd} c={c} />
      </View>
      <FieldError message={fieldErrors.preferredStart || fieldErrors.preferredEnd} />

      <Text style={[styles.sectionLabel, { color: c.text }]}>비선호 시간대 (선택)</Text>
      <View style={styles.row}>
        <TimeField label="시작" value={avoidStart} onChange={setAvoidStart} c={c} placeholder="예: 20:00" />
        <TimeField label="종료" value={avoidEnd} onChange={setAvoidEnd} c={c} placeholder="예: 22:00" />
      </View>
      <FieldError message={fieldErrors.avoidStart || fieldErrors.avoidEnd} />

      <Text style={[styles.sectionLabel, { color: c.text }]}>점심시간</Text>
      <View style={styles.row}>
        <TimeField label="시작" value={lunchStart} onChange={setLunchStart} c={c} />
        <TimeField label="종료" value={lunchEnd} onChange={setLunchEnd} c={c} />
      </View>
      <FieldError message={fieldErrors.lunchStart || fieldErrors.lunchEnd} />

      <View style={[styles.switchRow, { borderColor: c.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.sectionLabel, { color: c.text, marginTop: 0 }]}>야간 회의 가능 여부</Text>
          <Text style={[styles.helperText, { color: c.textMuted }]}>
            필요할 때만 야간 회의에 참여할 수 있어요
          </Text>
        </View>
        <Switch
          value={canJoinNightMeetings}
          onValueChange={setCanJoinNightMeetings}
          trackColor={{ false: c.border, true: c.mint }}
        />
      </View>

      {isTabletUp ? (
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: c.deepBlue, opacity: saving ? 0.7 : 1 }]}
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
        >
          <Text style={styles.saveButtonText}>{saving ? "저장하는 중..." : "저장하기"}</Text>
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
            style={[styles.saveButton, { backgroundColor: c.deepBlue, opacity: saving ? 0.7 : 1 }]}
            onPress={handleSave}
            disabled={saving}
            accessibilityRole="button"
          >
            <Text style={styles.saveButtonText}>{saving ? "저장하는 중..." : "저장하기"}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

function TimeField({
  label,
  value,
  onChange,
  c,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  c: ReturnType<typeof getColors>;
  placeholder?: string;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.timeLabel, { color: c.textMuted }]}>{label}</Text>
      <TextInput
        style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.surface }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder || "HH:mm"}
        placeholderTextColor={c.textMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.xs },
  title: { fontSize: 20, fontWeight: "700" },
  subtitle: { fontSize: 13, marginBottom: spacing.sm },
  sectionLabel: { fontSize: 14, fontWeight: "700", marginTop: spacing.md, marginBottom: spacing.xs },
  helperText: { fontSize: 12, marginTop: 2 },
  row: { flexDirection: "row", gap: spacing.sm },
  timeLabel: { fontSize: 12, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 44,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    paddingTop: spacing.md,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  saveButton: {
    borderRadius: radius.lg,
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 44,
    marginTop: spacing.md,
  },
  saveButtonText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  footer: { borderTopWidth: 1, padding: spacing.md },
});
