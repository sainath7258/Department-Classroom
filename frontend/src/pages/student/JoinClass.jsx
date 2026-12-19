import JoinBox from "../../components/JoinBox";

export default function JoinClass() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-indigo-700">Enrollment</p>
        <h1 className="font-display text-4xl">Join class</h1>
      </div>
      <JoinBox />
    </div>
  );
}
