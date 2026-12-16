import AppShell from "@/components/AppShell";
import ChatView from "@/components/ChatView";

export default async function ChatPage(props: PageProps<"/chat/[id]">) {
  const { id } = await props.params;
  return (
    <AppShell>
      <ChatView chatId={id} />
    </AppShell>
  );
}
