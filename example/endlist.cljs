(ns endlist
  (:require [cljs.reader :as reader]
            [clojure.string :as str]))

(defn check! [ok message]
  (when-not ok (throw (js/Error. message))))

(defn text? [x] (and (string? x) (not (str/blank? x))))

(defn index-by-id [items]
  (check! (and (vector? items) (seq items)) "Expected a non-empty vector")
  (doseq [{:keys [id title]} items]
    (check! (and (text? id) (re-matches #"[a-z0-9]+(-[a-z0-9]+)*" id)
                 (text? title)) "Invalid id or title"))
  (let [index (into {} (map (juxt :id identity) items))]
    (check! (= (count items) (count index)) "Duplicate id")
    index))

(defn summary [item] (select-keys item [:id :title]))

(defn library [edn]
  (let [{:keys [lists topics]} (reader/read-string edn)
        by-topic (index-by-id topics)
        by-list (index-by-id lists)
        refs (fn [ids] (mapv #(summary (by-topic %)) ids))
        incoming (fn [coll k id]
                   (->> coll (filter #(some #{id} (k %))) (mapv summary)))]
    (doseq [ids (concat (map :topics lists) (map :links topics))]
      (check! (and (vector? ids) (= (count ids) (count (set ids)))
                   (every? #(contains? by-topic %) ids))
              "Unknown or repeated topic reference"))
    (check! (every? (comp seq :topics) lists) "Empty list")
    (doseq [{:keys [question notes source]} topics]
      (check! (and (text? question) (vector? notes) (seq notes)
                   (every? #(and (text? (:by %)) (text? (:body %))) notes))
              "Invalid topic or note")
      (when source
        (check! (and (text? (:label source)) (text? (:url source))
                     (str/starts-with? (:url source) "https://"))
                "Source needs a label and an HTTPS URL")))
    ;; Only one hop is expanded. Even a circle of links yields finite answers.
    (fn [action id]
      (clj->js
       (case action
         "lists" {:lists (mapv #(assoc (summary %) :count (count (:topics %))) lists)}
         "list" (when-let [item (by-list id)] (update item :topics refs))
         "topic" (when-let [topic (by-topic id)]
                   (-> topic
                       (update :links refs)
                       (assoc :backlinks (incoming topics :links id)
                              :lists (incoming lists :topics id))))
         nil)))))

library
