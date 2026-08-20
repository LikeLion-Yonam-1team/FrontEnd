import React, { useCallback, useState } from "react";
import { useFocusEffect, router } from "expo-router";
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useThemeMode } from "../../../context/ThemeContext";
import { api, ApiRequestError } from "../../../lib/api";
import { gridColumns, GRID_MAX_WIDTH, useBreakpoint } from "../../../lib/responsive";
import { getColors, radius, shadow, spacing } from "../../../lib/theme";
import { EmptyView, ErrorView, FieldError, LoadingView } from "../../../components/StateViews";

interface Project {
  id: string;
  name: string;
  description?: string;
  memberCount: number;
}

export default function ProjectListScreen() {
  const { mode } = useThemeMode();
  const c = getColors(mode);
  const { breakpoint } = useBreakpoint();
  const columns = gridColumns(breakpoint);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ items: Project[] }>("/projects?limit=50&offset=0");
      setProjects(res.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "프로젝트 목록을 불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleCreate() {
    setCreateFieldErrors({});
    setCreating(true);
    try {
      await api.post("/projects", { name: newName.trim(), description: newDescription.trim() });
      setCreateOpen(false);
      setNewName("");
      setNewDescription("");
      await load();
    } catch (err) {
      if (err instanceof ApiRequestError && err.fields) {
        setCreateFieldErrors(err.fields);
      } else if (err instanceof ApiRequestError) {
        setCreateFieldErrors({ name: err.message });
      }
    } finally {
      setCreating(false);
    }
  }

  if (loading) return <LoadingView label="프로젝트 목록을 불러오는 중이에요..." />;
  if (error) return <ErrorView message={error} onRetry={load} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.background, padding: spacing.md }}>
      <View style={[styles.headerRow, { maxWidth: GRID_MAX_WIDTH, alignSelf: "center", width: "100%" }]}>
        <Text style={[styles.pageTitle, { color: c.text }]}>내 프로젝트</Text>
        <TouchableOpacity
          style={[styles.newButton, { backgroundColor: c.coral }]}
          onPress={() => setCreateOpen(true)}
          accessibilityRole="button"
        >
          <Text style={styles.newButtonText}>+ 새 프로젝트</Text>
        </TouchableOpacity>
      </View>

      {projects.length === 0 ? (
        <EmptyView
          title="아직 프로젝트가 없어요"
          description="새 프로젝트를 만들어 팀원을 초대해보세요"
        />
      ) : (
        <FlatList
          key={columns}
          data={projects}
          keyExtractor={(item) => item.id}
          numColumns={columns}
          contentContainerStyle={{ maxWidth: GRID_MAX_WIDTH, alignSelf: "center", width: "100%", gap: spacing.sm }}
          columnWrapperStyle={columns > 1 ? { gap: spacing.sm } : undefined}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.card,
                shadow(mode),
                { backgroundColor: c.surface, borderColor: c.border, flex: 1 / columns },
              ]}
              onPress={() => router.push(`/(main)/projects/${item.id}`)}
              accessibilityRole="button"
            >
              <Text style={[styles.cardTitle, { color: c.text }]}>{item.name}</Text>
              {item.description ? (
                <Text style={[styles.cardDesc, { color: c.textMuted }]} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
              <Text style={[styles.cardMeta, { color: c.mint }]}>팀원 {item.memberCount}명</Text>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal visible={createOpen} transparent animationType="fade" onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: c.surface }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>새 프로젝트 만들기</Text>

            <Text style={[styles.label, { color: c.text }]}>프로젝트 이름</Text>
            <TextInput
              style={[styles.input, { borderColor: c.border, color: c.text }]}
              value={newName}
              onChangeText={setNewName}
              placeholder="예: MWH 안전 커뮤니케이션"
              placeholderTextColor={c.textMuted}
            />
            <FieldError message={createFieldErrors.name} />

            <Text style={[styles.label, { color: c.text }]}>설명 (선택)</Text>
            <TextInput
              style={[styles.input, { borderColor: c.border, color: c.text }]}
              value={newDescription}
              onChangeText={setNewDescription}
              placeholder="간단한 설명을 입력해주세요"
              placeholderTextColor={c.textMuted}
            />
            <FieldError message={createFieldErrors.description} />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setCreateOpen(false)}
                accessibilityRole="button"
              >
                <Text style={{ color: c.textMuted }}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalCreateBtn, { backgroundColor: c.deepBlue, opacity: creating ? 0.7 : 1 }]}
                onPress={handleCreate}
                disabled={creating}
                accessibilityRole="button"
              >
                <Text style={styles.newButtonText}>{creating ? "생성 중..." : "만들기"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  pageTitle: { fontSize: 22, fontWeight: "700" },
  newButton: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  newButtonText: { color: "#fff", fontWeight: "700" },
  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardDesc: { fontSize: 13 },
  cardMeta: { fontSize: 12, fontWeight: "600", marginTop: spacing.xs },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  modalCard: { borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs },
  modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: spacing.sm },
  label: { fontSize: 13, fontWeight: "600", marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 44,
    marginBottom: spacing.xs,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  modalCancelBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.sm },
  modalCreateBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
});
