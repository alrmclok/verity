import AppShell from "@/components/AppShell";

export const metadata = { title: "About · Verity Chat" };

export default function About() {
  return (
    <AppShell sidebar={false}>
      <article className="mx-auto max-w-xl space-y-4 px-5 py-8 leading-relaxed">
        <h1 className="text-2xl font-bold">About Verity Chat</h1>
        <p>
          A joke chat app where you talk to Verity, a yellow smiley helper friend. It is an unofficial fan
          parody and has no connection to ThatMob.
        </p>
        <h2 className="pt-2 text-lg font-bold">Your data</h2>
        <p>
          Your chats are stored only in this browser. This app has no database and no accounts. Messages are
          sent to Google&apos;s Gemini API to generate replies, so don&apos;t share private info.
        </p>
        <p>
          Clearing this site&apos;s data, or using a private window, erases your chats. Use Export backup in the
          sidebar to keep a copy.
        </p>
      </article>
    </AppShell>
  );
}
