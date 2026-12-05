import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { StarInput } from "../common/rating";
import { Button, Field, Input, Textarea } from "../common/ui";
import { reviewService } from "../../services/reviews";
import { useToast } from "../../contexts/ToastContext";

export function ReviewForm({ orgSlug, onDone }: { orgSlug: string; onDone?: () => void }) {
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const submit = useMutation({
    mutationFn: () =>
      reviewService.submit({ orgSlug, rating, content, isAnonymous: anonymous, displayName: anonymous ? undefined : displayName }),
    onSuccess: (res) => {
      toast(res.message || "Thank you. Your opinion was submitted and appears after moderation.");
      qc.invalidateQueries({ queryKey: ["reviews", orgSlug] });
      setRating(0);
      setContent("");
      onDone?.();
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        if (!rating) {
          setError("Choose a rating first.");
          return;
        }
        submit.mutate();
      }}
    >
      <Field label="Your rating">
        <StarInput value={rating} onChange={setRating} />
      </Field>
      <Field label="Your opinion" hint="Your opinion is moderated before it appears publicly. It is not an official verification of this organization.">
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What should others know about this organization?"
          minLength={15}
          required
        />
      </Field>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        <label className="checkbox-row">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          Show publicly as “Anonymous”
        </label>
        {!anonymous && (
          <Field label="Display name">
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Sara T." maxLength={80} />
          </Field>
        )}
      </div>
      {error && <div className="form-banner error">{error}</div>}
      <Button type="submit" disabled={submit.isPending}>
        {submit.isPending ? "Submitting…" : "Submit for moderation"}
      </Button>
    </form>
  );
}

export function ReportDialog({ reviewId, onDone }: { reviewId: string; onDone: () => void }) {
  const [reason, setReason] = useState("Abusive or harmful content");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const { toast } = useToast();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        reviewService
          .report(reviewId, reason, details)
          .then((r) => {
            toast(r.message);
            onDone();
          })
          .catch((err: Error) => setError(err.message));
      }}
    >
      <Field label="Reason">
        <select className="select" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option>Abusive or harmful content</option>
          <option>False information</option>
          <option>Spam or advertising</option>
          <option>Personal information shared without consent</option>
          <option>Other</option>
        </select>
      </Field>
      <Field label="Details (optional)">
        <Textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Anything that helps moderators understand the problem." />
      </Field>
      {error && <div className="form-banner error">{error}</div>}
      <Button type="submit">Send report</Button>
    </form>
  );
}
