import { Choice } from "@utils/types";
import { Component } from "inferno";
import { FilterChipSelect } from "./common/filter-chip-select.tsx";

type State = {
  singleSelected: string[];
  toolbarLeftSelected: string[];
  toolbarRightSelected: string[];
  asyncOptions: Choice[];
  asyncSelected: string[];
  asyncQuery: string;
  multiSelected: string[];
};

const longCommunityOptions: Choice[] = [
  {
    label: "!Politica interna, europea e internazionale@feddit.it",
    value: "politica",
  },
  { label: "!Scienza e tecnologia@feddit.it", value: "scienza" },
  { label: "!Intelligenza Artificiale @feddit.it", value: "ai" },
  {
    label: "!Giornalismo e disordine informativo@feddit.it",
    value: "giornalismo",
  },
  {
    label:
      "superlongunbrokentokenwithoutanyspaces@very-long-federated-instance-domain.example",
    value: "unbroken",
  },
  { label: "العربية / עברית / 日本語 / 한국어", value: "unicode" },
  { label: "Short", value: "short" },
];

const narrowFilterOptions: Choice[] = [
  { label: "All", value: "all" },
  { label: "testAccount5", value: "u1" },
  { label: "TestAccount421", value: "u2" },
  { label: "poliverso.org/Max - Poliverso 🇪🇺🇮🇹", value: "u3" },
  { label: "poliversity.it/Elena Brescacin", value: "u4" },
];

const fakeAsyncUsers: Choice[] = [
  { label: "test_comm_9fo", value: "test_comm_9fo" },
  { label: "testAccount5", value: "testAccount5" },
  { label: "TestAccount421", value: "TestAccount421" },
  { label: "alice@lemmy.world", value: "alice" },
  { label: "bob@feddit.org", value: "bob" },
  {
    label: "very_long_username_for_overflow_testing@enterprise.lemmy.ml",
    value: "long_user",
  },
];

const multiTagOptions: Choice[] = [
  { label: "12345", value: "12345" },
  { label: "markdown", value: "markdown" },
  { label: "longtagforwrappingtesting", value: "longtagforwrappingtesting" },
  { label: "mixedcase", value: "mixedcase" },
  { label: "bosanski jezik", value: "bs" },
  { label: "العربية", value: "ar" },
  { label: "日本語", value: "ja" },
  { label: "한국어", value: "ko" },
  { label: "tag-with-dashes", value: "dashes" },
];

function filterAsyncUsers(query: string): Choice[] {
  const trimmed = query.trim().toLowerCase();
  if (trimmed.length < 2) {
    return [];
  }
  return fakeAsyncUsers.filter(user =>
    user.label.toLowerCase().includes(trimmed),
  );
}

export class TestComponent extends Component<Record<string, never>, State> {
  state: State = {
    singleSelected: ["politica"],
    toolbarLeftSelected: ["all"],
    toolbarRightSelected: ["all"],
    asyncOptions: [],
    asyncSelected: [],
    asyncQuery: "",
    multiSelected: [
      "12345",
      "markdown",
      "longtagforwrappingtesting",
      "mixedcase",
    ],
  };

  handleAsyncSearch = (query: string) => {
    this.setState({
      asyncQuery: query,
      asyncOptions: filterAsyncUsers(query),
    });
  };

  render() {
    return (
      <div className="card my-3 border-warning">
        <div className="card-body">
          <h2 className="h5 mb-3">FilterChipSelect Test Playground</h2>

          <div className="row g-3 mb-4">
            <div className="col-12 col-md-6">
              <div className="form-label">
                1. Single select (long names + Unicode)
              </div>
              <FilterChipSelect
                multiple={false}
                allOptions={longCommunityOptions}
                selectedOptions={this.state.singleSelected}
                onSelect={choices =>
                  this.setState({
                    singleSelected: choices.map(choice => choice.value),
                  })
                }
              />
              <div className="small text-body-secondary mt-1">
                Selected: {this.state.singleSelected.join(", ") || "none"}
              </div>
            </div>

            <div className="col-12 col-md-6">
              <div className="form-label">
                2. Async search (empty until 2+ chars, type &quot;te&quot;)
              </div>
              <FilterChipSelect
                label="appoint_mod"
                multiple={false}
                allOptions={this.state.asyncOptions}
                selectedOptions={this.state.asyncSelected}
                onSearch={this.handleAsyncSearch}
                onSelect={choices =>
                  this.setState({
                    asyncSelected: choices.map(choice => choice.value),
                  })
                }
              />
              <div className="small text-body-secondary mt-1">
                Query: &quot;{this.state.asyncQuery}&quot; | Selected:{" "}
                {this.state.asyncSelected.join(", ") || "none"}
              </div>
            </div>
          </div>

          <div className="mb-4">
            <div className="form-label">
              3. Narrow toolbar row (check right-edge overflow at 768px &amp;
              1280px)
            </div>
            <div className="d-flex flex-wrap justify-content-between gap-2 border rounded p-2">
              <div>
                <FilterChipSelect
                  multiple={false}
                  allOptions={narrowFilterOptions}
                  selectedOptions={this.state.toolbarLeftSelected}
                  onSelect={choices =>
                    this.setState({
                      toolbarLeftSelected: choices.map(choice => choice.value),
                    })
                  }
                />
              </div>
              <div>
                <FilterChipSelect
                  multiple={false}
                  allOptions={narrowFilterOptions}
                  selectedOptions={this.state.toolbarRightSelected}
                  onSelect={choices =>
                    this.setState({
                      toolbarRightSelected: choices.map(choice => choice.value),
                    })
                  }
                />
              </div>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-12 col-md-8">
              <div className="form-label">
                4. Multi-select chips (long tags + RTL/Unicode)
              </div>
              <FilterChipSelect
                multiple
                allOptions={multiTagOptions}
                selectedOptions={this.state.multiSelected}
                onSelect={choices =>
                  this.setState({
                    multiSelected: choices.map(choice => choice.value),
                  })
                }
              />
              <div className="small text-body-secondary mt-1">
                Selected: {this.state.multiSelected.join(", ") || "none"}
              </div>
            </div>

            <div className="col-12 col-md-4">
              <div className="form-label">5. Disabled state</div>
              <FilterChipSelect
                multiple={false}
                disabled
                allOptions={narrowFilterOptions}
                selectedOptions={["u1"]}
                onSelect={() => {}}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }
}
