import React from "react";
import { BookOpen, ChevronDown, ClipboardList } from "lucide-react";
import { useApp } from "./common.jsx";
import { Landscape } from "./art.jsx";

const questions = [
  [
    "What is a climate action?",
    "A project or policy that helps the city respond to climate change. This tracker focuses on actions that cut carbon dioxide (CO₂), such as adding bike lanes or switching to cleaner energy.",
  ],
  [
    "What does net zero mean?",
    "Net zero means balancing the CO₂ the city releases with the CO₂ it removes from the atmosphere. The city sets a target year for reaching that balance.",
  ],
  [
    "How will I be able to follow progress?",
    "Each action will be marked planned, in progress or completed. You will also see how much CO₂ the city estimates each action could avoid in a year.",
  ],
];
export function EmptyPublic() {
  const { m, num } = useApp();
  return (
    <section className="emptyPublic">
      <div className="hybridCard">
        <div className="hero">
          <Landscape />
          <div className="heroContent">
            <h1>
              {m ? (
                <>
                  Net zero by <strong>{m.year}</strong>
                </>
              ) : (
                "Our city’s climate actions"
              )}
            </h1>
            <p>
              {m ? (
                <>
                  {m.name} has set a baseline of{" "}
                  <b>{num(m.baseline)} tonnes of CO₂ per year.</b>
                </>
              ) : (
                "Follow the city’s efforts to cut carbon dioxide emissions and see what each project could achieve."
              )}
            </p>
          </div>
        </div>
        <div className="waiting">
          <div className="waitingIcon">
            <ClipboardList size={26} />
          </div>
          <div>
            <h2>No actions published yet</h2>
            <p>
              {m
                ? "The first action and its estimated impact will appear here when the city publishes it."
                : "The city hasn’t published a target or any actions yet. You’ll see them here when they’re available."}
            </p>
          </div>
        </div>
      </div>
      <div className="residentGuide">
        <h2>
          <BookOpen size={21} /> Understanding climate action
        </h2>
        <div className="faq">
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <ChevronDown size={19} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
