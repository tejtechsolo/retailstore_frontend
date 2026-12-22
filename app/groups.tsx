import type { Row } from "./data";
export function Groups({
  kind,
  labels,
  products,
  submit,
}: {
  kind: string;
  labels: string[];
  products: Row[];
  submit: (payload: Row, form?: HTMLFormElement) => void;
}) {
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p[kind], (counts.get(p[kind]) || 0) + 1);
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(
            { kind, name: new FormData(e.currentTarget).get("name") },
            e.currentTarget,
          );
        }}
      >
        <label>
          New {kind}
          <input required name="name" maxLength={100} />
        </label>
        <button>Add {kind}</button>
      </form>
      <p>
        Renaming updates every linked product. Previous invoices stay unchanged.
      </p>
      {labels.map((previous) => (
        <article key={previous}>
          <div>
            <strong>{previous}</strong>
            <small>{counts.get(previous) || 0} active products</small>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = new FormData(e.currentTarget).get("name");
              if (
                confirm(
                  "Rename " + previous + " to " + name + " across the catalog?",
                )
              )
                submit({ kind, previous, name });
            }}
          >
            <label>
              Rename {previous}
              <input
                name="name"
                defaultValue={previous}
                required
                maxLength={100}
              />
            </label>
            <button>Rename</button>
            <button
              type="button"
              disabled={counts.has(previous)}
              onClick={() =>
                confirm("Delete " + previous + "?") &&
                submit({ kind, previous })
              }
            >
              Delete
            </button>
          </form>
        </article>
      ))}
    </>
  );
}
