import type { Metadata } from "next";
import Link from "next/link";
import { paramCount } from "@neuronaut/core";
import { LessonArt } from "@/components/lesson-art";
import { SceneHead } from "@/components/scene-head";
import { SkewLab } from "@/components/train/skew-lab";
import { TrainLab } from "@/components/train/train-lab";
import "./train.css";

export const metadata: Metadata = {
  title: "Train a model",
  description: "Draw examples, train a small image model on your own device, then see where it fails. Your drawings are never uploaded or saved.",
};

export default function TrainPage() {
  return (
    <>
      <SceneHead
        name="leaves"
        size="compact"
        title="Train a model"
        line="Draw examples, train a small image model on this device, then find where it fails. Your drawings stay in this tab: nothing is uploaded, and leaving the page erases them."
        action={
          <a className="btn btn-ghost btn-lg" href="#tr-bench">
            Go to the drawing pad
          </a>
        }
      />
      <div className="wrap train-page">
      <TrainLab />
      <SkewLab />

      <section className="tr-why" aria-labelledby="tr-why-h">
        <h2 id="tr-why-h">What just happened</h2>
        <div className="tr-why-grid">
          <article>
            <LessonArt name="f2-learning-from-data" sizes="(max-width: 700px) 100vw, 33vw" decorative loop />
            <h3>It learned from examples, not rules</h3>
            <p>
              Nobody told it what a circle is. Training adjusted {paramCount(2).toLocaleString("en-US")} numbers, starting from random
              ones, until its guesses matched the labels.
            </p>
            <Link href="/lesson/f2-learning-from-data" className="tr-lesson">Lesson 1.2: How machines learn</Link>
          </article>
          <article>
            <LessonArt name="e3-bias" sizes="(max-width: 700px) 100vw, 33vw" decorative loop />
            <h3>What you leave out matters too</h3>
            <p>
              A model has only its examples to go on. If a group is missing from them, test that group on its own before you trust the
              model with it.
            </p>
            <Link href="/lesson/e3-bias" className="tr-lesson">Lesson 3.3: Bias and fairness</Link>
          </article>
          <div className="tr-limits">
            <h3>What the scores can&apos;t tell you</h3>
            <ul>
              <li><strong>A score is not certainty.</strong> 97% says how strongly this model leans, not that it is right 97 times in 100.</li>
              <li><strong>It always picks one of its labels.</strong> Test it with the spiral: the scores still add up to 100%, because &quot;neither&quot; is not an answer it has.</li>
              <li><strong>It knows very little.</strong> It has only met line drawings of 28 by 28 pixels, and only the ones you gave it.</li>
            </ul>
          </div>
        </div>
        <p className="tr-tiny">3D paper models, built in Blender with AI help. <Link href="/sources#src-assets">How they were made</Link>.</p>
      </section>
      </div>
    </>
  );
}
