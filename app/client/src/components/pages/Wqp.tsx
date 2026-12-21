/** @jsxImportSource @emotion/react */

import { css } from '@emotion/react';
import { useEffect, useMemo, useState } from 'react';
//components
import Page from 'components/shared/Page';
import NavBar from 'components/shared/NavBar';
import LoadingSpinner from 'components/shared/LoadingSpinner';
import ReactTable from 'components/shared/ReactTable';
// styled components
import { errorBoxStyles } from 'components/shared/MessageBoxes';
// contexts
import { useConfigFilesState } from 'contexts/ConfigFiles';
// errors
import { wqpCharacteristicDomainServiceError } from 'config/errorMessages';
// types
import { FetchStatus } from 'types';
// utilities
import { fetchParseCsv } from 'utils/fetchUtils';

const containerStyles = css`
  padding: 1rem;

  p {
    padding-bottom: 0;
    line-height: 1.375;
  }

  a {
    display: block;
    margin-bottom: 0.25rem;
    font-size: 1.25em;
    line-height: 1.125;
  }

  @media (min-width: 30em) {
    padding: 2rem;

    a {
      font-size: 1.375em;
    }

    hr {
      margin-top: 2rem;
    }
  }
`;

const modifiedErrorBoxStyles = css`
  ${errorBoxStyles}
  margin: 1.25rem;
`;

type CharacteristicDomainResults = Array<{
  Name: string;
  'Group Name': string;
}>;

function Wqp() {
  const configFiles = useConfigFilesState();

  const [status, setStatus] = useState<FetchStatus>('idle');
  const [wqxData, setWqxData] = useState<CharacteristicDomainResults>([]);

  useEffect(() => {
    if (status != 'idle') return;

    setStatus('pending');
    fetchParseCsv<CharacteristicDomainResults>(
      // TEMP: read from local ../tmp/Characteristic.CSV symlinked into public/
      '/Characteristic.CSV',
      // configFiles.data.services.waterQualityPortal.characteristicDomainValues,
    )
      .then((res) => {
        setWqxData(res);
        setStatus('success');
      })
      .catch((err) => {
        console.error(err);
        setStatus('failure');
      });
  }, []);

  const hmwByWqx: Record<string, string> = {};
  configFiles.data.characteristicGroupMappings.forEach((mapping) => {
    mapping.groupNames.forEach((groupName) => {
      hmwByWqx[groupName] = mapping.label;
    });
  });

  const data = useMemo(() => {
    return wqxData.map((datum) => ({
      characteristic: datum['Name'],
      wqxGroup: datum['Group Name'],
      hmwGroup: hmwByWqx[datum['Group Name']],
    }));
  }, [wqxData]);

  return (
    <Page>
      <NavBar title="Water Quality Portal Information" />
      {status === 'failure' && (
        <div css={modifiedErrorBoxStyles}>
          <p>{wqpCharacteristicDomainServiceError}</p>
        </div>
      )}
      {status === 'pending' && <LoadingSpinner />}
      {status === 'success' && (
        <div className="container" css={containerStyles}>
          <p>
            This page provides a way to compare How’s My Waterway and WQP
            characteristic groups. Measured characteristics in the monitoring
            location data submitted to Water Quality Portal are put into groups
            with similar characteristics. How's My Waterway groups the same
            characteristics into broader, public friendly categories. On the
            individual monitoring report pages in How's My Waterway you will be
            able to find the full list of characteristics submitted by an
            individual location, alongside their WQP groups.
          </p>
          <br />

          <ReactTable
            data={data}
            striped
            virtualized
            getColumns={(tableWidth: number) => {
              const columnWidth = tableWidth / 3 - 1;

              return [
                {
                  Header: "How's My Waterway Group",
                  accessor: 'hmwGroup',
                  width: columnWidth,
                  filterable: true,
                },
                {
                  Header: 'WQP Group',
                  accessor: 'wqxGroup',
                  width: columnWidth,
                  filterable: true,
                },
                {
                  Header: 'WQP Characteristic',
                  accessor: 'characteristic',
                  width: columnWidth,
                  filterable: true,
                },
              ];
            }}
          />
        </div>
      )}
    </Page>
  );
}

export default Wqp;
