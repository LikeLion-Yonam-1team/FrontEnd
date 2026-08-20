import React, { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useThemeMode } from "../../../../context/ThemeContext";
import { api, ApiRequestError } from "../../../../lib/api";
import { CONTENT_MAX_WIDTH, useBreakpoint } from "../../../../lib/responsive";
import { getColors, radius, shadow, spacing } from "../../../../lib/theme";
import { EmptyView, ErrorView, LoadingView } from "../../../../components/StateViews";

interface Member {
  id: string;
  name: string;
  country: string;
  role: "admin" | "member";
}

interface ProjectDetail {
  id: string;
  name: string;
  description?: string;
  isCurrentUserAdmin: boolean;
}

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { mode } = useThemeMode();
  const c = getColors(mode);
  const { isTabletUp } = useBreakpoint();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ project: ProjectDetail; members: { items: Member[] } }>(
        `/projects/${id}?limit=50&offset=0`
      );
      setProject(res.project);
      setMembers(res.members.items);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "프로젝트 정보를 불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) return <LoadingView label="프로젝트 정보를 불러오는 중이에요..." />;
  if (error) return <ErrorView message={error} onRetry={load} />;
  if (!project) return <EmptyView title="프로젝트를 찾을 수 없어요" />;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          isTabletUp && { maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center", width: "100%" },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: c.text }]}>{project.name}</Text>
            {project.description ? (
              <Text style={[styles.description, { color: c.textMuted }]}>{project.description}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.myPrefButton, { backgroundColor: c.mint }]}
              onPress={() => router.push(`/(main)/preferences/${project.id}`)}
              accessibilityRole="button"
            >
              <Text style={styles.myPrefButtonText}>내 근무 선호 설정하기</Text>
            </TouchableOpacity>

            <View style={styles.membersHeaderRow}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>팀원 ({members.length})</Text>
              {project.isCurrentUserAdmin ? (
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: c.coral }]}
                  onPress={() => router.push(`/(main)/projects/${project.id}/members/add`)}
                  accessibilityRole="button"
                >
                  <Text style={styles.addButtonText}>+ 팀원 추가</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={<EmptyView title="아직 팀원이 없어요" description="팀원을 추가해보세요" />}
        renderItem={({ item }) => (
          <View style={[styles.memberRow, shadow(mode), { backgroundColor: c.surface, borderColor: c.border }]}>
            <View>
              <Text style={[styles.memberName, { color: c.text }]}>{item.name}</Text>
              <Text style={[styles.memberMeta, { color: c.textMuted }]}>{item.country}</Text>
            </View>
            <View
              style={[
                styles.roleBadge,
                { backgroundColor: item.role === "admin" ? c.deepBlue : c.border },
              ]}
            >
              <Text style={{ color: item.role === "admin" ? "#fff" : c.textMuted, fontSize: 12, fontWeight: "600" }}>
                {item.role === "admin" ? "관리자" : "팀원"}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: { padding: spacing.md, gap: spacing.sm },
  header: { marginBottom: spacing.md, gap: spacing.sm },
  title: { fontSize: 22, fontWeight: "700" },
  description: { fontSize: 14 },
  myPrefButton: {
    borderRadius: radius.lg,
    paddingVertical: 12,
    alignItems: "center",
    minHeight: 44,
    marginTop: spacing.xs,
  },
  myPrefButtonText: { color: "#fff", fontWeight: "700" },
  membersHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.md,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  addButton: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    minHeight: 44,
    justifyContent: "center",
  },
  addButtonText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  memberRow: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  memberName: { fontSize: 15, fontWeight: "600" },
  memberMeta: { fontSize: 12, marginTop: 2 },
  roleBadge: { borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 4 },
});
